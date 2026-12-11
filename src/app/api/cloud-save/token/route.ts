import { createRemoteJWKSet, jwtVerify } from "jose";

export const runtime = "nodejs";

const domain = process.env.TOPSHELF_AUTH0_DOMAIN;
const audience = process.env.TOPSHELF_AUTH0_AUDIENCE;
const nativeClient = process.env.TOPSHELF_AUTH0_CLIENT_ID;
const clientId = process.env.TOPSHELF_AUTH0_VAULT_CLIENT_ID;
const clientSecret = process.env.TOPSHELF_AUTH0_VAULT_CLIENT_SECRET;
const origin = domain && /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(domain)
  ? `https://${domain.toLowerCase()}` : undefined;
const keys = origin && createRemoteJWKSet(new URL(`${origin}/.well-known/jwks.json`));
const connections = {
  google: process.env.TOPSHELF_AUTH0_GOOGLE_CONNECTION,
  microsoft: process.env.TOPSHELF_AUTH0_MICROSOFT_CONNECTION,
};
const ready = Boolean(origin && audience?.trim() && nativeClient && /^[a-z0-9_-]{1,128}$/i.test(nativeClient) &&
  clientId && clientSecret && Object.values(connections).every((name) => name && /^[\w-]{1,128}$/.test(name)) &&
  connections.google !== connections.microsoft);

function json(value: object, status: number) {
  return Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET() {
  if (!ready) return json({ error: "unavailable" }, 503);
  return json({ domain, clientId: nativeClient, audience, ...connections }, 200);
}

export async function POST(request: Request) {
  if (!ready || !origin || !keys || !audience) {
    return json({ error: "unavailable" }, 503);
  }

  const header = request.headers.get("authorization");
  const token = header && /^Bearer ([\w.-]{1,8192})$/.exec(header)?.[1];
  if (!token) return json({ error: "sign_in_required" }, 401);

  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer: origin + "/", audience, algorithms: ["RS256"], requiredClaims: ["exp", "sub"],
    });
    const scopes = typeof payload.scope === "string" ? payload.scope.split(" ") : [];
    if ((payload.azp ?? payload.client_id) !== nativeClient || !scopes.includes("cloud:save")) return json({ error: "access_denied" }, 403);
  } catch {
    return json({ error: "sign_in_required" }, 401);
  }

  const body = await request.json().catch(() => null);
  const provider: unknown = body?.provider;
  if (provider !== "google" && provider !== "microsoft") return json({ error: "unknown_drive" }, 400);
  const connection = connections[provider];
  if (!connection) return json({ error: "unavailable" }, 503);

  try {
    const response = await fetch(origin + "/oauth/token", {
      method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(12_000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, connection,
        grant_type: "urn:auth0:params:oauth:grant-type:token-exchange:federated-connection-access-token",
        subject_token: token, subject_token_type: "urn:ietf:params:oauth:token-type:access_token",
        requested_token_type: "http://auth0.com/oauth/token-type/federated-connection-access-token" }),
    });
    if (!response.ok) return json({ error: "drive_unavailable" }, response.status < 500 ? 403 : 502);
    const { access_token, expires_in } = await response.json();
    if (typeof access_token !== "string" || !Number.isFinite(expires_in) || expires_in <= 0) {
      return json({ error: "drive_unavailable" }, 502);
    }
    return json({ access_token, expires_in }, 200);
  } catch {
    return json({ error: "drive_unavailable" }, 502);
  }
}
