# TopShelf Platform API

The shared API runs in the website's Next.js Node runtime at **/api/platform/v1**. Independent apps authenticate against the same OpenID Connect provider and use only this API. The schema and the database credential belong to the Platform server. This implementation encrypts payloads **at rest**. The server can decrypt them after authorization.

## Identity and membership

- An OIDC issuer and subject identify a person across apps. A verified access token's OAuth client ID maps to a registered app. The API expects a JWT access token with type **at+jwt**, a dedicated Platform audience, an expiry, and a signed **client_id** or **azp** claim. ID tokens and request parameters cannot establish app identity.
- A new identity gets **username: null** from GET /me. PUT /me/username provisions the Platform profile. Usernames are case-insensitive at ingress and stored as 1–32 lowercase ASCII letters, digits, or underscores. Former usernames stay reserved to their original identity, so changing a username cannot redirect an old address to a new owner.
- A **private** community is hidden from nonmembers and requires a username-bound invitation. A **members-only** community exposes its name and slug to signed-in apps and requires an invitation. A **public** community exposes its metadata to signed-in apps and lets users join themselves. Every visibility level requires current membership for the member list and all payload access.
- Community creation makes the creator the owner and grants their current app send and receive access. Owners and admins control app grants. Only owners can invite admins. Member removal stops access on subsequent requests. A removed user can rejoin a public community by design.
- A send addresses a community slug and optionally a **recipient_username** and **target_app**. App grants can limit send and receive payload types separately. A broadcast is visible to eligible members who belonged to the community when it was sent. A directed transfer is visible only to its recipient through eligible apps. Internal user and community IDs stay in Postgres.

## API

All application routes take **Authorization: Bearer <Platform access token>**. JSON bodies use **Content-Type: application/json**. Responses are private and non-cacheable. Cross-origin browser apps need their origin registered for their OAuth client.

| Method and path | Result |
| --- | --- |
| GET /me | Profile and community memberships with roles |
| POST /users/check-username | Checks {"username":"alice"} |
| PUT /me/username | Sets username and optionally display_name and avatar_url |
| POST /communities | Creates a community from name, slug and optional visibility |
| GET /communities/:slug | Returns community metadata and the caller's role |
| POST /communities/:slug/join | Joins a public community or consumes the caller's invitation |
| GET /communities/:slug/members | Lists members by username. Accepts after and limit |
| POST /communities/:slug/invites | Invites an existing username for seven days. Optional role is member or admin |
| DELETE /communities/:slug/members/:username | Removes a member and any outstanding invitation for them |
| PUT /communities/:slug/apps/:app | Grants can_send and can_receive. Optional send_types and receive_types restrict that direction |
| DELETE /communities/:slug/apps/:app | Revokes access and removes the app's webhook for the community |
| POST /communities/:slug/transfer | Stores one encrypted transfer. Requires Idempotency-Key |
| GET /communities/:slug/transfers | Polls the signed app's unread inbox. Accepts app, since and limit |
| POST /transfers/:id/ack | Acknowledges the transfer for the current user and app |
| POST /communities/:slug/webhooks | Enables the current app's approved URL for broadcasts or disables it with enabled false |

Example transfer body

~~~json
{
  "payload_type": "inventory_item",
  "data": { "sku": "TOP-42", "quantity": 3 },
  "metadata": { "schema_version": 1 },
  "recipient_username": "alice",
  "target_app": "inventory",
  "expires_in_seconds": 3600
}
~~~

Omit recipient_username for a broadcast and target_app to allow any app holding that community's receive grant. Application-supplied data and metadata are encrypted together. The HTTP body limit is **1 MiB**. A transfer expires after seven days by default and may expire sooner or stay readable for up to 30 days. For larger files, send a file_reference containing an object identifier or a short-lived, scoped signed URL. Keep the object private and authorize each download or encrypt the object separately.

A new send returns **201** and a transfer_id. Repeating the same payload with the same key returns **200** and the original ID. Reusing the key for different data returns **409**. The limit is **60 new send attempts per minute per user and source app**, shared across communities. A **429** includes Retry-After. Persist the key with the event so retries use the same key and payload.

Polling defaults to 20 results, at most 25, ordered by creation time and transfer ID. A byte limit also bounds each response. Process each message durably and deduplicate by ID before acknowledging. Omit since during normal polling so a late transaction cannot be skipped by a timestamp watermark. To deliberately start at a given time, pass an inclusive UTC timestamp such as 2026-12-14T08:00:00.000Z. The optional app parameter is a consistency check against the signed client identity. An acknowledgment stays private to the user and app that made it.

## Connect an app

The example uses the [client](client.ts) with Authorization Code and PKCE. The exact authorization and token endpoints come from your provider. Register each app's redirect URI and configure an RFC 9068 access token profile for the Platform resource. If your provider uses a different resource parameter, adapt the authorization and token requests to its documented API-audience setting. Use the system browser and the OS credential store on desktop and mobile.

~~~ts
import {
  beginTopShelfSignIn,
  completeTopShelfSignIn,
  TopShelfPlatform,
} from "./client";

const identity = {
  authorizationEndpoint: "https://identity.example.com/oauth/authorize",
  tokenEndpoint: "https://identity.example.com/oauth/token",
  clientId: "inventory-desktop",
  redirectUri: "http://127.0.0.1:53118/oauth",
  resource: "https://api.example.com/topshelf-platform",
};

const { authorizationURL, pending } = await beginTopShelfSignIn(identity);
// Your app starts its loopback callback listener before opening the system browser.
await openSystemBrowser(authorizationURL);
const callback = await waitForOAuthRedirect();
const accessToken = await completeTopShelfSignIn(identity, callback, pending);
await secureTokenStore.save(accessToken);

const platform = new TopShelfPlatform("https://platform.example.com/api/platform/v1",
  () => secureTokenStore.currentAccessToken());

const me = await platform.me();
// Provision a username through PUT /me/username if me.username is null.

const event = await localOutbox.insert({ sku: "TOP-42", quantity: 3 });
// localOutbox generates and persists event.id before sending. Reuse it on retry.
const receipt = await platform.send("workshop", {
  payload_type: "inventory_item",
  data: event.data,
  recipient_username: "alice",
  target_app: "inventory",
}, event.id);

const inbox = await platform.poll("workshop");
for (const transfer of inbox.transfers) {
  await applyLocallyOnce(transfer.id, transfer.data);
  await platform.acknowledge(transfer.id);
}
// If has_more is true, poll again after acknowledging. Otherwise, back off between polls.
~~~

The device provides openSystemBrowser, waitForOAuthRedirect, secureTokenStore, localOutbox, and applyLocallyOnce. Use a maintained OIDC client for production browser sessions and token refresh. The sample never sends a client secret from a native or browser app.

## Mac Community module

Community uses the Platform API's identity profiles and encryption key ring. The Mac directory keeps enrolled profiles searchable by username, display name, and opt-in exact email after the app has closed. Presence is a separate lease. A normal quit removes it and a lost connection expires it in 18 seconds.

Apply [live.sql](live.sql) after the base schema and [live-grants.sql](live-grants.sql) after the base grants. Register the public Mac client as the app with ID `topshelf-mac`, or set `TOPSHELF_COMMUNITY_APP_ID` on the server to match its registered ID.

The gettopshelf.co build uses the existing Google Desktop OAuth client with `openid email profile`, a loopback callback, and PKCE. Set the Mac build's issuer to `https://gettopshelf.co/api/platform/v1/auth/google`, audience to `https://gettopshelf.co/api/platform/v1`, and client ID to the public Google Desktop client ID registered in the database. The relay uses the existing server-only `TOPSHELF_GOOGLE_DESKTOP_CLIENT_SECRET`, verifies Google's signed ID token and nonce, and issues its own 15-minute Platform access token. Configure a private P-256 signing JWK as `TOPSHELF_COMMUNITY_SIGNING_JWK` and an independent base64-encoded 32-byte `TOPSHELF_COMMUNITY_REFRESH_KEY`. The app receives an authenticated encrypted refresh session with a 30-day maximum lifetime. The relay uses Google UserInfo to revalidate the account when that session is refreshed. Google credentials are never returned in plaintext.

An alternative OIDC provider can use the exact redirect `topshelf-community://oauth/callback` with a public Authorization Code + PKCE client. Configure that provider to issue the Platform audience using the OAuth resource parameter and the JWT access-token profile described above.

The Mac build takes the public setting values `TOPSHELF_COMMUNITY_ISSUER`, `TOPSHELF_COMMUNITY_CLIENT_ID`, and `TOPSHELF_COMMUNITY_AUDIENCE`. `TOPSHELF_COMMUNITY_API` optionally overrides the default `https://gettopshelf.co/api/platform/v1` during builds. User tokens are stored in the login Keychain. The module opts users in when they sign in and make a profile.

The `/live/profile`, `/live/presence`, `/live/state`, `/live/deliveries`, and `/live/deliveries/:id/ack` routes require a nonempty `X-TopShelf-Session` UUID and a bearer token issued to the registered Mac app. Only the recipient's active session can read and acknowledge a delivery. Payloads are authenticated and encrypted at rest. Acknowledging removes the ciphertext immediately. Files are limited to 512 KiB and text to 16 KiB. The app keeps received items in memory and only writes a file or changes the clipboard after the recipient chooses the corresponding action.

Apply [live-discovery.sql](live-discovery.sql) and [live-maintenance.sql](live-maintenance.sql) as the schema owner. Apply [community-chat.sql](community-chat.sql) before deploying the API revision that introduces `/live/chat/*`, then install or confirm [live-schedule-supabase.sql](live-schedule-supabase.sql) on the existing Supabase project. The owner-run job removes expired deliveries, stale presence, and Community message and attachment payloads older than 30 days. On another Postgres host, schedule the same function with the schema-owner role. Keep that permission separate from the API login.

The `/live/chat/*` routes use the same authenticated app session. Only the two participants can access an accepted conversation. The first send creates a request that the recipient must accept to read the message or download its attachment. The recipient can be offline at send time. Attachments are limited to 3 MiB and fetched separately from the conversation page. Text and attachment bytes are encrypted at rest with AES-256-GCM. Desktop notifications are delivered by the running Mac client. The legacy `/live/deliveries` API retains its session-bound behavior for earlier builds.

Check `GET /api/platform/v1/live/ready` before enabling the Mac release. A `204` confirms the production deployment can load the signing and transfer keys and find the active Mac client and live tables. A `503` keeps Google sign-in closed while the service is unavailable. Verify two accounts can create profiles, find each other, exchange a message, clipboard text, and a small file, and see the other account go offline after signing out.

## Deployment and keys

1. Apply [schema.sql](schema.sql) with a migration owner. Create a NOLOGIN role named topshelf_platform_api, apply [grants.sql](grants.sql), and grant that role to the Platform server's dedicated database login. Keep the schema outside any database API's exposed schemas. Seed topshelf_platform.apps with the app's platform identifier and the exact OAuth client ID issued to that app. Reserve the Platform audience for access tokens and keep it distinct from client IDs.
2. Configure the server-only environment variables below. Use a pooled database endpoint for serverless deployments and keep the runtime outside the migration-owner role. The server configures verified TLS for remote databases and for production. Leave TLS parameters out of the database URL and set TOPSHELF_PLATFORM_DATABASE_CA if the database uses a private certificate authority.
3. Generate an independent random 32-byte key for each key ID and store the base64 value in your secret manager. For example, run `openssl rand -base64 32` in a secure administrative session. AES-256-GCM uses a fresh 96-bit nonce and 128-bit authentication tag. The key ID in each row selects the historical key. Authenticated data binds the ciphertext to its transfer, namespace, participants, apps and timestamps. The idempotency fingerprint uses an HMAC with a separately derived key.
4. Rotate in two deployments. First add the new key to every instance's ring, then switch the active key ID for writers. Retain previous keys while old payloads, replay windows, or restorable backups need them. Restrict key access to the API runtime and authorized operators. For larger deployments, inject keys from KMS or replace the keyring with KMS-wrapped data keys.
5. Use a privileged maintenance job to purge expired transfers after your replay-retention period. Deleting a transfer removes its receipts and queued notifications but keeps the audit record. The idempotency record lives as long as the transfer row. Keep it for at least the retry window you promise clients. Set separate retention and access rules for audit data.

| Environment variable | Purpose |
| --- | --- |
| TOPSHELF_PLATFORM_DATABASE_URL | Postgres URL for the service login |
| TOPSHELF_PLATFORM_DATABASE_CA | Optional database CA certificate |
| TOPSHELF_IDENTITY_ISSUER | Exact identity-provider issuer |
| TOPSHELF_IDENTITY_JWKS_URL | Trusted HTTPS signing-key endpoint |
| TOPSHELF_IDENTITY_AUDIENCE | Dedicated Platform API audience |
| TOPSHELF_TRANSFER_ACTIVE_KEY_ID | Key ID used for new writes |
| TOPSHELF_TRANSFER_KEYS_JSON | JSON map from key IDs to base64-encoded 32-byte keys |
| TOPSHELF_PLATFORM_WEB_ORIGINS_JSON | Optional JSON map from app IDs to exact allowed browser origins |
| TOPSHELF_PLATFORM_WEBHOOKS_JSON | Optional operator-approved map from app IDs to {url, secret} |
| TOPSHELF_WEBHOOK_DISPATCH_TOKEN | Separate high-entropy credential for the scheduler |

### Webhooks

Register an exact HTTPS endpoint per app in the server's webhook configuration and share a separate base64 32-byte signing key with that app out of band. An owner or admin using that app can enable the endpoint for each community where the app can receive. Runtime registration cannot add unapproved destinations.

Schedule POST /api/platform/v1/internal/webhooks/dispatch with the dispatcher bearer credential to deliver queued notifications. Delivery can occur more than once. Compare the HMAC-SHA256 of the timestamp, a dot, and the raw body against the hexadecimal digest in X-TopShelf-Signature using a constant-time comparison. Reject timestamps outside a short tolerance and deduplicate the X-TopShelf-Event ID. Webhooks signal broadcast activity only and contain no payload, sender, or recipient. The app still polls using a user's access token. Directed messages use the authenticated inbox only.

The sender checks resolved addresses, pins a public IP for the connection, verifies TLS for the registered hostname, and follows no redirects. Restrict server egress to vetted destinations as a second layer.

## Security checklist

- [ ] Configure dedicated-audience JWT access tokens, PKCE, exact callback URLs and app-specific client IDs.
- [ ] Keep the database schema private and keep migration, API and audit-reader permissions separate.
- [ ] Store encryption keys, webhook secrets and dispatcher credentials in a managed secret store. Audit access and rehearse rotation.
- [ ] Give each app the minimum community and payload-type permissions it needs. Review membership and app grants regularly.
- [ ] Apply edge throttles for malformed or unauthenticated requests in addition to the database send limit.
- [ ] Keep payloads, access tokens, key material and sensitive file URLs out of logs and analytics.
- [ ] Schedule expiry cleanup and webhook delivery. Monitor queue lag, rejected writes and dead deliveries.
- [ ] Verify cross-community isolation, targeted delivery, app revocation and retry behavior before production.

## Verification

Run `npm run typecheck` and `npm run build` from the repo root. For the integration check, start a disposable **local** Postgres database named topshelf_platform_test and set TOPSHELF_PLATFORM_TEST_DATABASE_URL to its admin connection string. Run `npm run test:platform`. The test requires an empty database and creates its own schema, service role and mock OIDC issuer.
