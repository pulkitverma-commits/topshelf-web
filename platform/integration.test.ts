import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { test } from "node:test";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { Pool } from "pg";
import { db } from "../src/lib/platform/db";
import { handlePlatformRequest } from "../src/lib/platform/router";
import { exchangeCommunityToken, googleCommunityClientId } from "../src/lib/platform/google-community";

test("community transfers enforce identity, encryption, delivery scope and idempotency", async (t) => {
  const testUrl = process.env.TOPSHELF_PLATFORM_TEST_DATABASE_URL;
  assert.ok(testUrl, "Provide an empty local topshelf_platform_test database");
  const connection = new URL(testUrl);
  assert.ok(["127.0.0.1", "localhost"].includes(connection.hostname));
  assert.equal(connection.pathname, "/topshelf_platform_test");

  const admin = new Pool({ connectionString: testUrl });
  t.after(async () => { await admin.end(); });
  const schemaExists = await admin.query("SELECT to_regnamespace('topshelf_platform') AS present");
  assert.equal(schemaExists.rows[0].present, null, "Use a fresh database for each test run");
  await admin.query(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
  await admin.query(await readFile(new URL("./live.sql", import.meta.url), "utf8"));
  await admin.query(await readFile(new URL("./live-discovery.sql", import.meta.url), "utf8"));
  await admin.query(await readFile(new URL("./live-maintenance.sql", import.meta.url), "utf8"));
  const password = randomBytes(20).toString("hex");
  await admin.query("CREATE ROLE topshelf_platform_api NOLOGIN");
  await admin.query("CREATE ROLE topshelf_platform_test_user LOGIN PASSWORD '" + password + "'");
  await admin.query("GRANT topshelf_platform_api TO topshelf_platform_test_user");
  await admin.query(await readFile(new URL("./grants.sql", import.meta.url), "utf8"));
  await admin.query(await readFile(new URL("./live-grants.sql", import.meta.url), "utf8"));
  await admin.query(await readFile(new URL("./community-chat.sql", import.meta.url), "utf8"));
  await admin.query("INSERT INTO topshelf_platform.apps (id, oidc_client_id) VALUES " +
    "('desk', 'desktop-client'), ('inventory', 'inventory-client'), ('other', 'other-client')");

  connection.username = "topshelf_platform_test_user";
  connection.password = password;
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const jwk = { ...await exportJWK(publicKey), kid: "test-key", alg: "RS256" };
  const issuer = "https://identity.topshelf.test";
  const audience = "https://api.topshelf.test/platform";
  const server = createServer((_, response) => {
    response.setHeader("Content-Type", "application/json");
    response.end(JSON.stringify({ keys: [jwk] }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => { server.close(); server.closeAllConnections(); });
  const addr = server.address();
  assert.ok(addr && typeof addr === "object");
  Object.assign(process.env, { NODE_ENV: "test" });
  process.env.TOPSHELF_IDENTITY_ISSUER = issuer;
  process.env.TOPSHELF_IDENTITY_AUDIENCE = audience;
  process.env.TOPSHELF_IDENTITY_JWKS_URL = "http://127.0.0.1:" + addr.port + "/jwks";
  process.env.TOPSHELF_PLATFORM_DATABASE_URL = connection.href;
  process.env.TOPSHELF_TRANSFER_ACTIVE_KEY_ID = "test-key-1";
  process.env.TOPSHELF_TRANSFER_KEYS_JSON = JSON.stringify({ "test-key-1": randomBytes(32).toString("base64") });
  process.env.TOPSHELF_PLATFORM_WEBHOOKS_JSON = JSON.stringify({
    inventory: { url: "https://hooks.topshelf.test/notify", secret: randomBytes(32).toString("base64") },
  });
  process.env.TOPSHELF_PLATFORM_WEB_ORIGINS_JSON = JSON.stringify({ inventory: ["https://inventory.topshelf.test"] });
  process.env.TOPSHELF_COMMUNITY_APP_ID = "desk";
  process.env.TOPSHELF_WEBHOOK_DISPATCH_TOKEN = randomBytes(32).toString("hex");
  t.after(async () => { await db().end(); });

  const signed = (subject: string, client: string, type = "at+jwt") =>
    new SignJWT({ client_id: client }).setProtectedHeader({ alg: "RS256", kid: "test-key", typ: type })
      .setIssuer(issuer).setAudience(audience).setSubject(subject).setIssuedAt().setExpirationTime("15m").sign(privateKey);
  const [owner, ownerInventory, bob, bobInventory, carol, outsider, idToken, unregistered] = await Promise.all([
    signed("owner", "desktop-client"), signed("owner", "inventory-client"),
    signed("bob", "desktop-client"), signed("bob", "inventory-client"),
    signed("carol", "inventory-client"), signed("outsider", "other-client"),
    signed("owner", "desktop-client", "JWT"), signed("owner", "unregistered-client"),
  ]);

  async function call(token: string, method: string, path: string, body?: unknown, key?: string, origin?: string,
                      session?: string, extraHeaders?: Record<string, string>) {
    const url = new URL(path, "https://api.topshelf.test");
    const headers = new Headers({ Authorization: "Bearer " + token, ...extraHeaders });
    if (body !== undefined) headers.set("Content-Type", "application/json");
    if (key) headers.set("Idempotency-Key", key);
    if (origin) headers.set("Origin", origin);
    if (session) headers.set("X-TopShelf-Session", session);
    const response = await handlePlatformRequest(new Request(url, {
      headers, method, ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    }), url.pathname.split("/").filter(Boolean));
    assert.equal(response.headers.get("cache-control"), "no-store");
    const data = response.status === 204 ? null : await response.json();
    return { status: response.status, data, headers: response.headers };
  }

  assert.equal((await call(idToken, "GET", "/me")).status, 401);
  assert.equal((await call(unregistered, "GET", "/me")).status, 403);
  assert.equal((await call(owner, "GET", "/me")).data.username, null);
  const origin = "https://inventory.topshelf.test";
  const preflight = await handlePlatformRequest(new Request("https://api.topshelf.test/me", {
    method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "GET" },
  }), ["me"]);
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
  assert.equal((await call(ownerInventory, "GET", "/me", undefined, undefined, origin)).status, 200);
  assert.equal((await call(owner, "GET", "/me", undefined, undefined, origin)).status, 403);
  assert.equal((await call(ownerInventory, "GET", "/me", undefined, undefined, "https://unknown.topshelf.test")).status, 403);

  await t.test("two distinct Google Community identities can securely exchange live messages", async () => {
    const googleClientId = googleCommunityClientId();
    const deviceApp = "topshelf-mac";
    const { privateKey: key } = await generateKeyPair("ES256", { extractable: true });
    process.env.TOPSHELF_COMMUNITY_SIGNING_JWK = JSON.stringify(await exportJWK(key));
    process.env.TOPSHELF_COMMUNITY_REFRESH_KEY = randomBytes(32).toString("base64");
    process.env.TOPSHELF_GOOGLE_DESKTOP_CLIENT_SECRET = "test-google-client-secret";
    process.env.TOPSHELF_COMMUNITY_APP_ID = deviceApp;
    const unready = await call("", "GET", "/live/ready");
    assert.equal(unready.status, 503);
    assert.equal(unready.data.error, "platform_unavailable");
    await admin.query("INSERT INTO topshelf_platform.apps (id, oidc_client_id) VALUES ($1, $2)", [deviceApp, googleClientId]);
    assert.equal((await call("", "GET", "/live/ready")).status, 204);
    assert.equal((await call("", "POST", "/live/ready")).status, 405);
    const payload = (grant: Record<string, string>) => new Request("https://gettopshelf.co/api/platform/v1/auth/google/token", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...grant, client_id: googleClientId }),
    });
    const fixtureProvider = {
      async exchange(fields: URLSearchParams) {
        assert.equal(fields.get("client_secret"), "test-google-client-secret");
        const identifier = fields.get("code") ?? fields.get("refresh_token")?.replace("google-refresh-", "");
        assert.ok(identifier === "test-alice" || identifier === "test-bob");
        return { access_token: identifier, refresh_token: "google-refresh-" + identifier };
      },
      async identify(reply: Record<string, unknown>, nonce: string) {
        assert.equal(nonce, "n".repeat(48));
        return { subject: String(reply.access_token), email: `${reply.access_token}@example.test` };
      },
      async identifyRefreshed(access: string) { return { subject: access, email: `${access}@example.test` }; },
    };
    try {
      const grant = (subject: string) => ({
        grant_type: "authorization_code", code: subject, code_verifier: "v".repeat(64),
        redirect_uri: "http://127.0.0.1:54321/oauth", nonce: "n".repeat(48),
      });
      await assert.rejects(exchangeCommunityToken(payload({ ...grant("test-alice"), redirect_uri: "https://example.com/oauth" }), fixtureProvider),
        { status: 400 });
      const sessions = await Promise.all(["test-alice", "test-bob"].map(async (id) =>
        (await exchangeCommunityToken(payload(grant(id)), fixtureProvider)).json()));
      assert.notEqual(sessions[0].access_token, sessions[1].access_token);
      assert.ok(!sessions[0].refresh_token.includes("google-refresh"));
      const refreshGrant = (response: { refresh_token: string }) =>
        payload({ grant_type: "refresh_token", refresh_token: response.refresh_token });
      const refresh = await (await exchangeCommunityToken(refreshGrant(sessions[0]), fixtureProvider)).json();
      assert.ok(refresh.access_token);
      await assert.rejects(exchangeCommunityToken(refreshGrant(sessions[0]), {
        ...fixtureProvider, async identifyRefreshed() { return { subject: "test-bob" }; },
      }), { status: 401 });
      const [alice, bob] = [refresh.access_token, sessions[1].access_token];
      const [left, right] = [randomUUID(), randomUUID()];
      for (const [token, session, username] of [[alice, left, "community_alice"], [bob, right, "community_bob"]]) {
        assert.equal((await call(token, "GET", "/me")).data.username, null);
        assert.equal((await call(token, "PUT", "/live/profile", { username, display_name: username === "community_bob" ? "Bob Morgan" : "Alice" }, undefined, undefined, session)).status, 200);
        assert.equal((await call(token, "POST", "/live/presence", undefined, undefined, undefined, session)).status, 204);
      }
      assert.equal((await call(alice, "GET", "/live/state?q=community_b", undefined, undefined, undefined, left)).data.people[0].username, "community_bob");
      const search = (term: string) => call(alice, "GET", "/live/state", undefined, undefined, undefined, left,
        { "X-TopShelf-Search": encodeURIComponent(term) });
      assert.equal((await search("Morgan")).data.people[0].username, "community_bob");
      assert.deepEqual((await search("test-bob@example.test")).data.people, []);
      assert.equal((await call(bob, "PUT", "/live/presence", undefined, undefined, undefined, right,
        { "X-TopShelf-Email-Discovery": "1" })).status, 204);
      await admin.query("UPDATE topshelf_platform.live_presence SET last_email_lookup = NULL WHERE session_id = $1", [left]);
      const exact = (await search("Test-Bob@example.test")).data;
      assert.equal(exact.emailMatch, true);
      assert.deepEqual(exact.people, [{ username: "community_bob", display_name: "Bob Morgan", avatar_jpeg: null }]);
      assert.equal((await call(bob, "PUT", "/live/presence", undefined, undefined, undefined, right)).status, 204);
      await admin.query("UPDATE topshelf_platform.live_presence SET last_email_lookup = NULL WHERE session_id = $1", [left]);
      assert.deepEqual((await search("test-bob@example.test")).data.people, []);
      const message = { id: randomUUID(), recipient: "community_bob", kind: "chat", payload: { text: "Hello Bob" } };
      assert.equal((await call(alice, "POST", "/live/deliveries", message, undefined, undefined, left)).status, 204);
      const receivedMessage = (await call(bob, "GET", "/live/state", undefined, undefined, undefined, right)).data.incoming[0];
      assert.equal(receivedMessage.payload.text, "Hello Bob");
      assert.ok(Number.isSafeInteger(receivedMessage.created_at_ms) && Math.abs(Date.now() - receivedMessage.created_at_ms) < 60_000);
      const reply = { id: randomUUID(), recipient: "community_alice", kind: "chat", payload: { text: "Hello Alice" } };
      assert.equal((await call(bob, "POST", "/live/deliveries", reply, undefined, undefined, right)).status, 204);
      assert.equal((await call(alice, "GET", "/live/state", undefined, undefined, undefined, left)).data.incoming[0].payload.text, "Hello Alice");

      const clipboard = { id: randomUUID(), recipient: "community_bob", kind: "clipboard", payload: { text: "Clipboard test" } };
      const file = { id: randomUUID(), recipient: "community_bob", kind: "file", payload: {
        name: "community-test.txt", bytes: Buffer.from("Test file contents").toString("base64"),
      } };
      for (const item of [clipboard, file]) {
        assert.equal((await call(alice, "POST", "/live/deliveries", item, undefined, undefined, left)).status, 204);
      }
      const received = (await call(bob, "GET", "/live/state", undefined, undefined, undefined, right)).data.incoming;
      assert.deepEqual(received.find((item: { id: string }) => item.id === clipboard.id)?.payload, clipboard.payload);
      assert.deepEqual(received.find((item: { id: string }) => item.id === file.id)?.payload, file.payload);
      assert.equal((await call(bob, "POST", `/live/deliveries/${file.id}/ack`, undefined, undefined, undefined, right)).status, 204);
      const sealed = await admin.query("SELECT octet_length(encrypted_payload) AS remaining FROM topshelf_platform.live_deliveries WHERE id = $1", [file.id]);
      assert.equal(sealed.rows[0].remaining, 0);

      assert.equal((await call(bob, "DELETE", "/live/presence", undefined, undefined, undefined, right)).status, 204);
      assert.equal((await call(alice, "POST", "/live/deliveries", { ...message, id: randomUUID() },
        undefined, undefined, left)).data.error, "recipient_offline");

      const chat = (token: string, session: string, method: string, path: string, body?: unknown, term?: string) =>
        call(token, method, "/live/chat/" + path, body, undefined, undefined, session,
          term ? { "X-TopShelf-Search": encodeURIComponent(term) } : undefined);
      const offline = await chat(alice, left, "GET", "state", undefined, "Morgan");
      assert.deepEqual(offline.data.people, [{ username: "community_bob", display_name: "Bob Morgan", avatar_jpeg: null, online: false }]);
      assert.deepEqual((await chat(alice, left, "GET", "state", undefined, "test-bob@example.test")).data.people, []);
      const fileBytes = Buffer.alloc(2_500_000, 37).toString("base64");
      const queued = { id: randomUUID(), recipient: "community_bob", kind: "file",
        payload: { name: "launch.pdf", text: "Updated brief", bytes: fileBytes } };
      assert.equal((await chat(alice, left, "POST", "messages", queued)).status, 204);
      assert.equal((await chat(alice, left, "POST", "messages", queued)).status, 204);
      assert.equal((await chat(alice, left, "POST", "messages", { ...queued, id: randomUUID() })).data.error, "request_pending");
      const stored = await admin.query("SELECT encrypted_payload, encrypted_attachment FROM topshelf_platform.community_messages WHERE id=$1", [queued.id]);
      assert.equal(stored.rowCount, 1);
      assert.equal(stored.rows[0].encrypted_payload.includes("Updated brief"), false);
      assert.notDeepEqual(stored.rows[0].encrypted_attachment, Buffer.from(fileBytes, "base64"));

      const reconnected = randomUUID();
      assert.equal((await call(bob, "POST", "/live/presence", undefined, undefined, undefined, reconnected,
        { "X-TopShelf-Email-Discovery": "1" })).status, 204);
      const pending = (await chat(bob, reconnected, "GET", "state")).data.chats[0];
      assert.equal(pending.status, "pending");
      assert.equal(pending.unread_id, queued.id);
      assert.deepEqual((await chat(bob, reconnected, "GET", "messages/community_alice")).data.messages, []);
      assert.equal((await chat(bob, reconnected, "GET", "attachment/" + queued.id)).status, 404);
      assert.equal((await chat(alice, left, "PUT", "people/community_bob", { action: "accept" })).status, 403);
      assert.equal((await chat(bob, reconnected, "PUT", "people/community_alice", { action: "accept" })).status, 204);
      const timeline = (await chat(bob, reconnected, "GET", "messages/community_alice")).data.messages;
      assert.deepEqual(timeline[0].payload, { name: "launch.pdf", text: "Updated brief", size: 2_500_000 });
      assert.ok((await chat(bob, reconnected, "GET", "attachment/" + queued.id)).data.bytes === fileBytes);
      assert.equal((await chat(bob, reconnected, "POST", "read/" + queued.id)).status, 204);
      assert.equal((await chat(bob, reconnected, "GET", "state")).data.chats[0].unread_count, 0);
      assert.equal((await chat(bob, reconnected, "PUT", "people/community_alice", { action: "report", reason: "spam" })).status, 204);
      assert.equal((await chat(bob, reconnected, "PUT", "people/community_alice", { action: "block" })).status, 204);
      assert.deepEqual((await chat(alice, left, "GET", "state", undefined, "@community_bob")).data.people, []);
      assert.equal((await chat(alice, left, "GET", "attachment/" + queued.id)).status, 404);
      assert.equal((await call(alice, "POST", "/live/deliveries", { ...message, id: randomUUID() },
        undefined, undefined, left)).data.error, "contact_unavailable");
      assert.equal((await chat(bob, reconnected, "PUT", "people/community_alice", { action: "unblock" })).status, 204);
      assert.equal((await call(bob, "DELETE", "/live/presence", undefined, undefined, undefined, reconnected)).status, 204);
      await admin.query("UPDATE topshelf_platform.community_directory SET last_email_lookup=NULL");
      const optedIn = (await chat(alice, left, "GET", "state", undefined, "test-bob@example.test")).data;
      assert.equal(optedIn.emailMatch, true);
      assert.equal(optedIn.people[0].online, false);
      const selected = await chat(alice, left, "GET", "state?peer=community_bob", undefined, "unrelated");
      assert.deepEqual(selected.data.people, []);
      assert.equal(selected.data.selectedPerson.username, "community_bob");
      assert.equal(selected.data.selectedPerson.online, false);

      await assert.rejects(db().query("SELECT topshelf_platform.purge_expired_live_rows()"), { code: "42501" });
      await admin.query("UPDATE topshelf_platform.live_presence SET expires_at = now() - interval '1 second' WHERE session_id = $1", [left]);
      await admin.query("UPDATE topshelf_platform.live_deliveries SET expires_at = now() - interval '1 second' WHERE id = $1", [message.id]);
      await admin.query("SELECT topshelf_platform.purge_expired_live_rows()");
      assert.equal((await admin.query("SELECT 1 FROM topshelf_platform.live_presence WHERE session_id = $1", [left])).rowCount, 0);
      assert.equal((await admin.query("SELECT 1 FROM topshelf_platform.live_deliveries WHERE id = $1", [message.id])).rowCount, 0);
      assert.equal((await admin.query("SELECT 1 FROM topshelf_platform.live_deliveries WHERE id = $1", [reply.id])).rowCount, 1);
    } finally {
      process.env.TOPSHELF_COMMUNITY_APP_ID = "desk";
    }
  });

  assert.equal((await call(owner, "PUT", "/me/username", { username: "Alice" })).data.username, "alice");
  assert.equal((await call(bob, "PUT", "/me/username", { username: "alice" })).status, 409);
  for (const [token, name] of [[bob, "bob"], [carol, "carol"], [outsider, "outsider"]]) {
    assert.equal((await call(token, "PUT", "/me/username", { username: name })).status, 200);
  }
  assert.equal((await call(owner, "PUT", "/me/username", { username: "alice_new" })).status, 200);
  assert.equal((await call(bob, "POST", "/users/check-username", { username: "alice" })).data.available, false);
  assert.equal((await call(bob, "PUT", "/me/username", { username: "alice" })).status, 409);

  await t.test("live discovery and delivery are restricted to running app sessions", async () => {
    const [aliceSession, bobSession, freshBobSession, unknownSession] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
    const live = (token: string, session: string, method: string, path: string, body?: unknown) =>
      call(token, method, "/live/" + path, body, undefined, undefined, session);
    const online = (token: string, session: string) => live(token, session, "POST", "presence");
    const poll = (token: string, session: string, q = "") => live(token, session, "GET", "state?q=" + q);
    const send = (body: Record<string, unknown>) => live(owner, aliceSession, "POST", "deliveries", body);
    const unprovisioned = await signed("unprovisioned", "desktop-client");
    assert.equal((await online(unprovisioned, unknownSession)).data.error, "username_required");
    assert.equal((await online(ownerInventory, aliceSession)).data.error, "live_app_required");
    assert.equal((await live(bob, bobSession, "PUT", "profile", { username: "alice_new", display_name: "Bob" })).status, 409);
    assert.equal((await live(bob, bobSession, "PUT", "profile", { username: "bob", display_name: "Bob" })).status, 200);
    assert.equal((await online(owner, aliceSession)).status, 204);
    const text = { id: randomUUID(), kind: "clipboard", recipient: "bob", payload: { text: "only Bob receives this" } };
    assert.equal((await send(text)).data.error, "recipient_offline");
    assert.equal((await online(bob, bobSession)).status, 204);
    assert.equal((await online(bob, freshBobSession)).data.error, "already_online");
    assert.deepEqual((await poll(owner, aliceSession, "bo")).data.people, [
      { username: "bob", display_name: "Bob", avatar_jpeg: null },
    ]);
    assert.deepEqual((await poll(owner, aliceSession, "ca")).data.people, []);
    assert.equal((await poll(bob, unknownSession)).data.error, "presence_expired");
    assert.equal((await send(text)).status, 204);
    assert.equal((await send(text)).status, 204);
    assert.equal((await send({ ...text, payload: { text: "different request" } })).data.error, "idempotency_conflict");
    assert.deepEqual((await poll(owner, aliceSession)).data.incoming, []);
    const inbox = (await poll(bob, bobSession)).data.incoming;
    assert.equal(inbox.length, 1);
    assert.equal(inbox[0].sender, "alice_new");
    assert.equal(inbox[0].payload.text, text.payload.text);
    assert.equal((await admin.query("SELECT encrypted_payload FROM topshelf_platform.live_deliveries WHERE id = $1", [text.id]))
      .rows[0].encrypted_payload.includes(text.payload.text), false);
    assert.equal((await live(bob, bobSession, "POST", "deliveries/" + text.id + "/ack")).status, 204);
    assert.deepEqual((await poll(bob, bobSession)).data.incoming, []);
    const file = { id: randomUUID(), kind: "file", recipient: "bob", payload: { name: "hello.txt", bytes: "aGVsbG8=" } };
    assert.equal((await send(file)).status, 204);
    assert.deepEqual((await poll(bob, bobSession)).data.incoming[0].payload, file.payload);
    assert.equal((await live(bob, bobSession, "DELETE", "presence")).status, 204);
    assert.deepEqual((await poll(owner, aliceSession)).data.people, []);
    assert.equal((await send({ ...file, id: randomUUID() })).data.error, "recipient_offline");
    assert.equal((await online(bob, freshBobSession)).status, 204);
    assert.deepEqual((await poll(bob, freshBobSession)).data.incoming, []);
    await admin.query("UPDATE topshelf_platform.live_presence SET expires_at = clock_timestamp() - interval '1 second' WHERE session_id = $1",
      [freshBobSession]);
    assert.equal((await send({ ...file, id: randomUUID() })).data.error, "recipient_offline");
    assert.equal((await live(bob, freshBobSession, "PUT", "presence")).data.error, "presence_expired");
  });

  const base = "/communities/workshop";
  const create = await call(owner, "POST", "/communities", { slug: "workshop", name: "Workshop" });
  assert.equal(create.status, 201);
  assert.equal(create.data.role, "owner");
  assert.equal(create.data.id, undefined);
  assert.equal((await call(outsider, "GET", base)).status, 404);
  assert.equal((await call(outsider, "POST", base + "/join")).status, 404);
  for (const [token, name] of [[bob, "bob"], [carol, "carol"]]) {
    assert.equal((await call(owner, "POST", base + "/invites", { username: name })).status, 204);
    assert.equal((await call(token, "POST", base + "/join")).data.role, "member");
  }
  const members = await call(bob, "GET", base + "/members?limit=2");
  assert.equal(members.data.members.length, 2);
  assert.equal(members.data.next, "bob");
  assert.equal(members.data.members[0].id, undefined);
  assert.equal((await call(outsider, "GET", base + "/members")).status, 404);
  assert.equal((await call(bobInventory, "GET", base + "/transfers")).status, 403);
  assert.equal((await call(bob, "PUT", base + "/apps/inventory", { can_send: true, can_receive: true })).status, 403);
  assert.equal((await call(owner, "PUT", base + "/apps/inventory", {
    can_send: false, can_receive: true, receive_types: ["profile_update"],
  })).status, 200);
  assert.equal((await call(ownerInventory, "POST", base + "/webhooks", { url: "https://localhost/internal" })).status, 403);
  assert.equal((await call(ownerInventory, "POST", base + "/webhooks", { url: "https://hooks.topshelf.test/notify" })).status, 200);
  assert.equal((await call(ownerInventory, "POST", "/internal/webhooks/dispatch")).status, 401);

  const directed = { payload_type: "profile_update", data: { z: "private PDF reference", a: 7 },
    metadata: { note: "encrypted metadata" }, recipient_username: "Bob", target_app: "inventory" };
  const idempotency = randomUUID();
  const writes = await Promise.all([
    call(owner, "POST", base + "/transfer", directed, idempotency),
    call(owner, "POST", base + "/transfer", { ...directed, data: { a: 7, z: "private PDF reference" } }, idempotency),
  ]);
  assert.deepEqual(writes.map((write) => write.status).sort(), [200, 201]);
  const transferId = writes[0].data.transfer_id;
  assert.equal(writes[1].data.transfer_id, transferId);
  assert.equal((await call(owner, "POST", base + "/transfer", { ...directed, metadata: {} }, idempotency)).status, 409);
  assert.equal((await call(owner, "POST", base + "/transfer", { ...directed, payload_type: "inventory_item" }, randomUUID())).status, 403);
  assert.equal((await call(bobInventory, "POST", base + "/transfer", directed, randomUUID())).status, 403);
  assert.equal((await call(outsider, "GET", base + "/transfers")).status, 404);
  assert.equal((await call(bob, "GET", base + "/transfers?app=inventory")).status, 403);
  assert.equal((await call(bob, "GET", base + "/transfers")).data.transfers.length, 0);
  assert.equal((await call(carol, "GET", base + "/transfers")).data.transfers.length, 0);
  assert.equal((await call(carol, "POST", "/transfers/" + transferId + "/ack")).status, 404);
  const inbox = await call(bobInventory, "GET", base + "/transfers");
  assert.equal(inbox.data.transfers.length, 1);
  assert.equal(inbox.data.transfers[0].sender_username, "alice_new");
  assert.deepEqual(inbox.data.transfers[0].data, directed.data);
  assert.deepEqual(inbox.data.transfers[0].metadata, directed.metadata);
  assert.equal(inbox.data.transfers[0].sender_user_id, undefined);
  assert.equal(inbox.data.transfers[0].recipient_user_id, undefined);
  const raw = await admin.query("SELECT encrypted_payload, nonce, auth_tag, metadata FROM topshelf_platform.transfers WHERE id = $1", [transferId]);
  assert.equal(raw.rows[0].nonce.length, 12);
  assert.equal(raw.rows[0].auth_tag.length, 16);
  assert.equal(raw.rows[0].encrypted_payload.includes("private PDF reference"), false);
  assert.equal(raw.rows[0].encrypted_payload.includes("encrypted metadata"), false);
  assert.deepEqual(raw.rows[0].metadata, { encoding: 1 });
  assert.equal((await admin.query("SELECT 1 FROM topshelf_platform.webhook_outbox")).rowCount, 0);
  assert.equal((await call(bobInventory, "POST", "/transfers/" + transferId + "/ack")).status, 204);
  assert.equal((await call(bobInventory, "POST", "/transfers/" + transferId + "/ack")).status, 204);
  assert.equal((await call(bobInventory, "GET", base + "/transfers")).data.transfers.length, 0);
  const audit = await admin.query("SELECT event FROM topshelf_platform.transfer_audit WHERE transfer_id = $1 ORDER BY id", [transferId]);
  assert.deepEqual(audit.rows, [{ event: "sent" }, { event: "acknowledged" }]);
  await assert.rejects(db().query("UPDATE topshelf_platform.transfer_audit SET event = 'sent'"), { code: "42501" });

  const broadcastBody = { payload_type: "profile_update", data: ["shared"] };
  const broadcast = await call(owner, "POST", base + "/transfer", broadcastBody, randomUUID());
  assert.equal(broadcast.status, 201);
  assert.equal((await admin.query("SELECT app_id FROM topshelf_platform.webhook_outbox")).rows[0].app_id, "inventory");
  assert.equal((await call(bobInventory, "POST", "/transfers/" + broadcast.data.transfer_id + "/ack")).status, 204);
  assert.equal((await call(bob, "GET", base + "/transfers")).data.transfers.length, 1);
  assert.equal((await call(carol, "GET", base + "/transfers")).data.transfers.length, 1);
  assert.equal((await call(owner, "POST", base + "/invites", { username: "outsider" })).status, 204);
  assert.equal((await call(outsider, "POST", base + "/join")).status, 200);
  assert.equal((await call(owner, "PUT", base + "/apps/other", { can_send: false, can_receive: true })).status, 200);
  assert.equal((await call(outsider, "GET", base + "/transfers")).data.transfers.length, 0);
  assert.equal((await call(owner, "DELETE", base + "/members/carol")).status, 204);
  assert.equal((await call(carol, "GET", base + "/transfers")).status, 404);

  const expiring = await call(owner, "POST", base + "/transfer", {
    payload_type: "profile_update", data: "short lived", recipient_username: "bob", expires_in_seconds: 1,
  }, randomUUID());
  assert.equal(expiring.status, 201);
  await new Promise((resolve) => setTimeout(resolve, 1_100));
  assert.equal((await call(bob, "POST", "/transfers/" + expiring.data.transfer_id + "/ack")).status, 404);
  assert.equal((await call(owner, "POST", base + "/transfer", {
    payload_type: "profile_update", data: "x".repeat(1_048_576),
  }, randomUUID())).status, 413);

  await admin.query("UPDATE topshelf_platform.send_rate_limits SET request_count = 59, " +
    "window_start = date_trunc('minute', clock_timestamp()) WHERE app_id = 'desk'");
  const midnight = await Promise.all([
    call(owner, "POST", base + "/transfer", broadcastBody, randomUUID()),
    call(owner, "POST", base + "/transfer", broadcastBody, randomUUID()),
  ]);
  assert.deepEqual(midnight.map((entry) => entry.status).sort(), [201, 429]);
  assert.equal(midnight.find((entry) => entry.status === 429)?.headers.get("retry-after"), "60");
  assert.equal((await call(owner, "POST", base + "/transfer", directed, idempotency)).status, 200);

  await admin.query("UPDATE topshelf_platform.transfers SET payload_type = 'notification' WHERE id = $1",
    [broadcast.data.transfer_id]);
  assert.equal((await call(bob, "GET", base + "/transfers")).status, 500);
  assert.equal((await call(owner, "DELETE", base + "/apps/inventory")).status, 204);
  assert.equal((await call(bobInventory, "GET", base + "/transfers")).status, 403);
});
