# TopShelf — marketing website

The [gettopshelf.co](https://gettopshelf.co) site for TopShelf, the macOS app that turns the MacBook notch into a workspace.
Built with Next.js (App Router), React, TypeScript, Tailwind CSS v4, Motion for React and Lucide icons.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build + type check
npm start
```

Requires Node 18.18 or later.

## Before launch: fill in the config

All product facts live in **`src/config/site.ts`**: name, URL, download and purchase links, minimum macOS
version, trial length, prices, licence terms, feature flags (AI workspace tab, hero headline variant) and the
example shortcut.

Any value written in square brackets (for example `"[TRIAL LENGTH]"`) is treated as an unconfirmed
placeholder and is shown on the page with a dashed underline. Replace it with the verified value and the
marking disappears automatically.

Other copy to confirm:

- **FAQ answers** — `src/lib/demo-data.ts` → `FAQS`. Answers flagged `toConfirm: true` show a
  "To confirm before launch" tag and are left out of the FAQ structured data until you remove the flag.
- **Display behaviour without a notch** — `src/components/sections/built-for-mac.tsx`.
- **Legal pages** — `src/app/(legal)/privacy` and `src/app/(legal)/terms` contain placeholders.
- **`siteConfig.url`** — set to the production domain so canonical URLs, Open Graph and the sitemap are right.

Pricing adapts to `offers`: disable `monthly` or `lifetime` and the Monthly/Lifetime switch disappears;
disable `trial` and the trial card is removed.

## Structure

```
src/
  app/                      layout (fonts, metadata), page, legal pages, robots, sitemap, OG image, icon
  config/site.ts            every configurable product detail
  lib/demo-data.ts          mock tracks, files, features, story steps, FAQs, customiser options
  components/
    demo-provider.tsx       shared local state for the demos (music, timer, Shelf files, meeting)
    mac/macbook.tsx         reusable MacBook, wallpaper, menu bar, dock, desktop window
    topshelf/               notch building blocks: hero notch, widgets, Shelf, album art, file icons
    playground/             grouped feature tabs and lazy-loaded interactive demos
    sections/               nav, hero, concept, story, built-for-Mac, details, customiser, pricing, FAQ, CTA/footer
    ui/                     buttons, placeholders, scribbles, reveal, segmented control
```

## Notes

- The home playground and [feature guide](https://gettopshelf.co/features) cover the public preview and
  features in development builds. Cloud Save, Device Health and Send Securely use interactive simulations
  with sample data. The download version and checksum come from `src/config/latest-build.json`.
- Every demo runs locally in the browser with mock data. Nothing connects to macOS, music apps or calendars,
  and on-page labels such as "Joined (demo)" make that clear.
- Motion respects the visitor's reduced-motion setting (`MotionConfig reducedMotion="user"` plus a CSS fallback
  for keyframe loops). Scroll-linked scenes switch to tap-to-change on smaller screens.
- Album artwork, file icons, wallpaper and illustrations are original CSS/SVG, so there are no image assets to
  license or optimise. The menu bar uses a neutral glyph, not Apple's logo.
- Fonts: Instrument Sans (display), Questrial (body), Caveat (hand-drawn notes), self-hosted via `next/font`.
## Windows Cloud Save

The Windows app uses Auth0 Universal Login to sign in and My Account Connected Accounts to link a drive. `GET /api/cloud-save/token` supplies public sign-in settings once the server is configured. `POST /api/cloud-save/token` verifies the signed Auth0 access token, then exchanges it server-side for a short-lived provider token. The app uploads files directly to the user's drive.

1. Create a first-party **Native** Auth0 app with Authorization Code and Refresh Token grants using PKCE. Add `co.gettopshelf.windows://cloud/login` and `co.gettopshelf.windows://cloud/connect` to Allowed Callback URLs. Enable an Auth0 login connection such as a database or social identity provider.
2. Create an RS256 API for Cloud Save, for example with the identifier `https://gettopshelf.co/api/cloud-save`. Add the `cloud:save` permission, allow offline access and enable consent skipping for the first-party app. Configure the Native app's Multi-Resource Refresh Token policy for `cloud:save` on that API and `create:me:connected_accounts` and `read:me:connected_accounts` on the Auth0 My Account API (`https://<tenant-domain>/me/`). Enable My Account API access for the app and use the same tenant domain throughout.
3. Set up dedicated Google and Microsoft Connected Accounts connections for Token Vault. Configure the provider registrations with `https://<tenant-domain>/login/callback`. For Google, register a **Web application** client, enable the Google Drive API, and allow `https://www.googleapis.com/auth/drive.file`. For Microsoft, use a web redirect and an OAuth connection that supports personal Microsoft accounts, using the `common` v2 endpoint if supporting both work and personal accounts. Grant delegated `User.Read` and `Files.ReadWrite` and request `offline_access`. Enable the provider connections for the Native app's Connected Accounts flow. Each TopShelf login supports one linked account per provider.
4. Create an Auth0 **Custom API Client** associated with the Cloud Save API. Enable the Token Vault access-token-exchange grant. Configure client secret authentication and store the secret in the website's server environment.
5. Set the public values in the website server environment. Deploy the website API and test sign-in and an upload to each provider from a Windows build. Windows 1.2.4 and later fetch these public settings on demand.

| Public setting | Value |
| --- | --- |
| `TOPSHELF_AUTH0_DOMAIN` | Auth0 tenant hostname, without `https://` |
| `TOPSHELF_AUTH0_CLIENT_ID` | Native application client ID |
| `TOPSHELF_AUTH0_AUDIENCE` | Cloud Save API identifier |
| `TOPSHELF_AUTH0_GOOGLE_CONNECTION` | Dedicated Google Connected Accounts connection name |
| `TOPSHELF_AUTH0_MICROSOFT_CONNECTION` | Dedicated Microsoft Connected Accounts connection name |

Set `TOPSHELF_AUTH0_VAULT_CLIENT_ID` and `TOPSHELF_AUTH0_VAULT_CLIENT_SECRET` in the website server environment. Use the Custom API Client's ID and secret.

[Auth0 Token Vault setup](https://auth0.com/docs/secure/call-apis-on-users-behalf/token-vault/configure-token-vault) · [Auth0 Connected Accounts](https://auth0.com/docs/secure/call-apis-on-users-behalf/token-vault/connected-accounts-for-token-vault)
