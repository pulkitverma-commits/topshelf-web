import { createHmac } from "node:crypto";
import {
  CompactEncrypt, SignJWT, compactDecrypt, createRemoteJWKSet, importJWK, jwtVerify,
  type JWK,
} from "jose";
import { activeTransferKeyId } from "./crypto";
import { db } from "./db";
import { ApiError, invalid, json, objectBody } from "./http";

export const communityIssuer = "https://gettopshelf.co/api/platform/v1/auth/google";
const platformAudience = "https://gettopshelf.co/api/platform/v1";
const googleIssuer = "https://accounts.google.com";
const defaultClientId = "233732592157-97jevep24j10se15n9mhi3gbjpdr33gt.apps.googleusercontent.com";
const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"), { timeoutDuration: 4_000 });
const accessSeconds = 900;
const refreshSeconds = 30 * 86_400;
const privateKeyId = "community-v1";
const refreshType = "topshelf-community-refresh+jwe";

export function googleCommunityClientId() {
  return process.env.TOPSHELF_GOOGLE_DESKTOP_CLIENT_ID?.trim() || defaultClientId;
}

export function communityAppId() {
  return process.env.TOPSHELF_COMMUNITY_APP_ID ?? "topshelf-mac";
}

async function loadKeys(signingJwk: string, encodedRefreshKey: string) {
  const privateKey = JSON.parse(signingJwk) as JWK;
  const refresh = Buffer.from(encodedRefreshKey, "base64");
  if (privateKey.kty !== "EC" || privateKey.crv !== "P-256" || !privateKey.d ||
      refresh.length !== 32 || refresh.toString("base64") !== encodedRefreshKey) {
    throw new Error("Invalid Community keys");
  }
  const { kty, crv, x, y } = privateKey;
  const signing = await importJWK(privateKey, "ES256");
  const verifying = await importJWK({ kty, crv, x, y }, "ES256");
  return { signing, verifying, refresh };
}

let storedKeys: ReturnType<typeof loadKeys> | undefined;

function keys() {
  if (!storedKeys) {
    const signing = process.env.TOPSHELF_COMMUNITY_SIGNING_JWK;
    const refresh = process.env.TOPSHELF_COMMUNITY_REFRESH_KEY;
    if (!signing || !refresh) throw new ApiError(503, "platform_unavailable");
    storedKeys = loadKeys(signing, refresh);
  }
  return storedKeys;
}

export async function requireCommunitySignInReady() {
  let check = "oauth configuration";
  try {
    const secret = process.env.TOPSHELF_GOOGLE_DESKTOP_CLIENT_SECRET?.trim();
    if (!secret) throw new Error("Missing Community OAuth configuration");
    check = "session keys";
    await keys();
    check = "payload keys";
    activeTransferKeyId();
    check = "database connection";
    const result = await db().query(
      "SELECT id FROM topshelf_platform.apps WHERE id = $1 AND oidc_client_id = $2 AND active " +
      "AND to_regclass('topshelf_platform.live_presence') IS NOT NULL " +
      "AND to_regclass('topshelf_platform.live_deliveries') IS NOT NULL",
      [communityAppId(), googleCommunityClientId()],
    );
    check = "database registration";
    if (!result.rowCount) throw new Error("Community database is not initialized");
    return secret;
  } catch (error) {
    const message = error instanceof Error ? error.message.toLowerCase() : "";
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
    const reason = /tenant or user not found/.test(message) ? "pooler tenant" :
      /startup parameter/.test(message) ? "pooler startup parameter" :
      /connection timed? ?out|timeout expired/.test(message) ? "connection timeout" :
      /^[A-Z0-9_]{2,32}$/.test(code) ? code : "unavailable";
    console.warn("TopShelf Community readiness check failed", check, reason);
    throw new ApiError(503, "platform_unavailable", { "Retry-After": "15" });
  }
}

function safeCredential(value: unknown): value is string {
  return typeof value === "string" && /^[!-~]{1,4096}$/.test(value);
}

function validSubject(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 255;
}

type Provider = {
  exchange(fields: URLSearchParams): Promise<Record<string, unknown>>;
  identify(reply: Record<string, unknown>, nonce: string): Promise<GoogleIdentity>;
  identifyRefreshed(access: string): Promise<GoogleIdentity>;
};

type GoogleIdentity = { subject: string; email?: string };

function verifiedEmail(claims: Record<string, unknown>) {
  return claims.email_verified === true && typeof claims.email === "string" ? claims.email : undefined;
}

export async function communityEmailKey(email: string | undefined) {
  const normalized = email?.trim().toLowerCase();
  if (!normalized || normalized.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) return null;
  const { refresh } = await keys();
  return createHmac("sha256", refresh).update("topshelf-community-email\0").update(normalized).digest("hex");
}

const google: Provider = {
  async exchange(fields) {
    const reply = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", body: fields, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(12_000),
    });
    const data = await reply.json();
    if (data?.error === "invalid_grant") throw new ApiError(401, "sign_in_required");
    if (data?.error === "invalid_client") throw new ApiError(503, "platform_unavailable");
    if (!reply.ok || !safeCredential(data?.access_token)) throw new ApiError(502, "google_unavailable");
    return data;
  },
  async identify(reply, nonce) {
    if (typeof reply.id_token !== "string") throw new ApiError(401, "sign_in_required");
    try {
      const { payload } = await jwtVerify(reply.id_token, googleKeys, {
        algorithms: ["RS256"], issuer: [googleIssuer, "accounts.google.com"], audience: googleCommunityClientId(),
        requiredClaims: ["sub", "iat", "exp", "nonce"], clockTolerance: 5, maxTokenAge: "10m",
      });
      if (!validSubject(payload.sub) || payload.nonce !== nonce ||
          (payload.azp !== undefined && payload.azp !== googleCommunityClientId()) ||
          (Array.isArray(payload.aud) && payload.aud.length > 1 && payload.azp !== googleCommunityClientId())) {
        throw new Error("Wrong Google identity binding");
      }
      return { subject: payload.sub, email: verifiedEmail(payload) };
    } catch {
      throw new ApiError(401, "sign_in_required");
    }
  },
  async identifyRefreshed(access) {
    const reply = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: "Bearer " + access }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(12_000),
    });
    if (reply.status === 401 || reply.status === 403) throw new ApiError(401, "sign_in_required");
    if (!reply.ok) throw new ApiError(502, "google_unavailable");
    const data = await reply.json();
    if (!validSubject(data?.sub)) throw new ApiError(401, "sign_in_required");
    return { subject: data.sub, email: verifiedEmail(data) };
  },
};

async function accessToken(identity: GoogleIdentity) {
  const { signing } = await keys();
  const emailKey = await communityEmailKey(identity.email);
  return new SignJWT({ client_id: googleCommunityClientId(), ...(emailKey && { email_key: emailKey }) })
    .setProtectedHeader({ typ: "at+jwt", alg: "ES256", kid: privateKeyId })
    .setIssuer(communityIssuer).setAudience(platformAudience).setSubject(identity.subject)
    .setIssuedAt().setExpirationTime(`${accessSeconds}s`).sign(signing);
}

export async function verifyCommunityAccess(token: string) {
  const { verifying } = await keys();
  try {
    const { payload, protectedHeader } = await jwtVerify(token, verifying, {
      algorithms: ["ES256"], issuer: communityIssuer, audience: platformAudience, typ: "at+jwt",
      requiredClaims: ["sub", "iat", "exp", "client_id"], maxTokenAge: accessSeconds, clockTolerance: 5,
    });
    if (protectedHeader.kid !== privateKeyId || !validSubject(payload.sub) ||
        payload.client_id !== googleCommunityClientId()) throw new Error("Wrong Community client");
    const emailKey = typeof payload.email_key === "string" && /^[a-f0-9]{64}$/.test(payload.email_key) ? payload.email_key : undefined;
    return { issuer: googleIssuer, subject: payload.sub, clientId: googleCommunityClientId(), emailKey };
  } catch {
    throw new ApiError(401, "invalid_access_token", { "WWW-Authenticate": "Bearer" });
  }
}

type RefreshSession = { sub: string; token: string; expires: number; clientId: string };

async function readRefresh(token: string): Promise<RefreshSession> {
  const { refresh } = await keys();
  try {
    const packet = await compactDecrypt(token, refresh, {
      keyManagementAlgorithms: ["dir"], contentEncryptionAlgorithms: ["A256GCM"],
    });
    const session = JSON.parse(new TextDecoder().decode(packet.plaintext)) as RefreshSession;
    if (packet.protectedHeader.typ !== refreshType || !validSubject(session.sub) ||
        session.clientId !== googleCommunityClientId() || !safeCredential(session.token) ||
        !Number.isSafeInteger(session.expires) || session.expires <= Date.now() / 1_000) {
      throw new Error("Invalid refresh session");
    }
    return session;
  } catch {
    throw new ApiError(401, "sign_in_required");
  }
}

async function writeRefresh(session: RefreshSession) {
  const { refresh } = await keys();
  return new CompactEncrypt(Buffer.from(JSON.stringify(session)))
    .setProtectedHeader({ alg: "dir", enc: "A256GCM", typ: refreshType }).encrypt(refresh);
}

export async function exchangeCommunityToken(request: Request, provider: Provider = google): Promise<Response> {
  const body = await objectBody(request, 12_288);
  const clientId = googleCommunityClientId();
  if (body.client_id !== clientId) return invalid();
  const fields = new URLSearchParams({ client_id: clientId });
  let identity: GoogleIdentity;
  let refreshToken: string | undefined;
  if (body.grant_type === "authorization_code") {
    const port = typeof body.redirect_uri === "string" &&
      /^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})\/oauth$/.exec(body.redirect_uri);
    if (!port || Number(port[1]) > 65535 || typeof body.redirect_uri !== "string" ||
        !safeCredential(body.code) || typeof body.code_verifier !== "string" ||
        !/^[A-Za-z0-9._~-]{43,128}$/.test(body.code_verifier) ||
        typeof body.nonce !== "string" || !/^[A-Za-z0-9_-]{32,128}$/.test(body.nonce)) return invalid();
    fields.set("grant_type", "authorization_code");
    fields.set("redirect_uri", body.redirect_uri);
    fields.set("code", body.code);
    fields.set("code_verifier", body.code_verifier);
    fields.set("client_secret", await requireCommunitySignInReady());
    const reply = await provider.exchange(fields);
    identity = await provider.identify(reply, body.nonce);
    if (safeCredential(reply.refresh_token)) {
      refreshToken = await writeRefresh({ sub: identity.subject, token: reply.refresh_token, clientId,
        expires: Math.floor(Date.now() / 1_000) + refreshSeconds });
    }
  } else if (body.grant_type === "refresh_token" && typeof body.refresh_token === "string" &&
             body.refresh_token.length <= 8_192 && /^[A-Za-z0-9_.-]+$/.test(body.refresh_token)) {
    const session = await readRefresh(body.refresh_token);
    fields.set("grant_type", "refresh_token");
    fields.set("refresh_token", session.token);
    fields.set("client_secret", await requireCommunitySignInReady());
    const reply = await provider.exchange(fields);
    if (!safeCredential(reply.access_token)) throw new ApiError(502, "google_unavailable");
    identity = await provider.identifyRefreshed(reply.access_token);
    if (identity.subject !== session.sub) throw new ApiError(401, "sign_in_required");
    refreshToken = safeCredential(reply.refresh_token)
      ? await writeRefresh({ ...session, token: reply.refresh_token }) : body.refresh_token;
  } else {
    return invalid();
  }
  return json({
    access_token: await accessToken(identity), expires_in: accessSeconds, token_type: "Bearer",
    ...(refreshToken && { refresh_token: refreshToken }),
  });
}
