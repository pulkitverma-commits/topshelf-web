import { createRemoteJWKSet, decodeJwt, jwtVerify } from "jose";
import type { PoolClient } from "pg";
import { db } from "./db";
import { ApiError } from "./http";
import { communityIssuer, verifyCommunityAccess } from "./google-community";

export type Principal = {
  issuer: string;
  subject: string;
  app: string;
  emailKey?: string;
};

export type User = {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  created_at: Date;
};

let identity: { issuer: string; audience: string; jwks: ReturnType<typeof createRemoteJWKSet> } | undefined;

function configuration() {
  if (identity) return identity;
  const issuer = process.env.TOPSHELF_IDENTITY_ISSUER;
  const audience = process.env.TOPSHELF_IDENTITY_AUDIENCE;
  const jwksUrl = process.env.TOPSHELF_IDENTITY_JWKS_URL;
  if (!issuer || !audience || !jwksUrl) return null;
  const endpoint = new URL(jwksUrl);
  const issuerUrl = new URL(issuer);
  const localTest = process.env.NODE_ENV === "test" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname);
  if ((!localTest && (endpoint.protocol !== "https:" || issuerUrl.protocol !== "https:")) ||
      endpoint.username || endpoint.password || issuerUrl.username || issuerUrl.password) {
    throw new Error("Identity URLs require HTTPS and no credentials");
  }
  identity = { issuer, audience, jwks: createRemoteJWKSet(endpoint, { timeoutDuration: 3_000 }) };
  return identity;
}

export async function authenticate(request: Request): Promise<Principal> {
  const token = /^Bearer ([A-Za-z0-9_.-]{1,8192})$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) throw new ApiError(401, "authentication_required", { "WWW-Authenticate": "Bearer" });
  let issuer: string | undefined;
  try { issuer = decodeJwt(token).iss; }
  catch { throw invalidToken(); }
  const credentials = issuer === communityIssuer ? await verifyCommunityAccess(token) : await verifyExternalAccess(token);
  const query = await db().query<{ id: string }>(
    "SELECT id FROM topshelf_platform.apps WHERE oidc_client_id = $1 AND active",
    [credentials.clientId],
  );
  const app = query.rows[0]?.id;
  if (!app) throw new ApiError(403, "unregistered_app");
  const emailKey = "emailKey" in credentials && typeof credentials.emailKey === "string" ? credentials.emailKey : undefined;
  return { issuer: credentials.issuer, subject: credentials.subject, app, emailKey };
}

function invalidToken() { return new ApiError(401, "invalid_access_token", { "WWW-Authenticate": "Bearer" }); }

async function verifyExternalAccess(token: string) {
  const config = configuration();
  if (!config) throw invalidToken();
  let subject: string;
  let clientId: string;
  try {
    const { payload } = await jwtVerify(token, config.jwks, {
      issuer: config.issuer,
      audience: config.audience,
      algorithms: ["RS256", "ES256", "PS256"],
      typ: "at+jwt",
      requiredClaims: ["sub", "exp", "iat"],
      clockTolerance: 5,
    });
    const client = payload.client_id;
    const party = payload.azp;
    const claim = client ?? party;
    if (typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 255 ||
        typeof claim !== "string" || !claim || claim.length > 255 || claim === config.audience ||
        (party !== undefined && typeof party !== "string") ||
        (client !== undefined && party !== undefined && client !== party)) {
      throw new Error("Missing or inconsistent identity claims");
    }
    subject = payload.sub;
    clientId = claim;
  } catch {
    throw invalidToken();
  }
  return { issuer: config.issuer, subject, clientId };
}

export async function findUser(principal: Principal, client: PoolClient | ReturnType<typeof db> = db()) {
  const row = await client.query<User>(
    "SELECT id, username, display_name, avatar_url, created_at FROM topshelf_platform.users " +
      "WHERE identity_issuer = $1 AND identity_subject = $2",
    [principal.issuer, principal.subject],
  );
  return row.rows[0];
}

export async function requireUser(principal: Principal) {
  const user = await findUser(principal);
  if (!user) throw new ApiError(409, "username_required");
  return user;
}

export function publicUser(user: User) {
  return { username: user.username, display_name: user.display_name, avatar_url: user.avatar_url, created_at: user.created_at };
}
