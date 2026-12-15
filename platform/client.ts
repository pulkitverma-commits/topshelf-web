type TokenProvider = () => Promise<string>;

export type TransferInput = {
  payload_type: string;
  data: unknown;
  metadata?: Record<string, unknown>;
  recipient_username?: string;
  target_app?: string;
  expires_in_seconds?: number;
};

export type Transfer = {
  id: string;
  community: string;
  sender_username: string;
  source_app: string;
  target_app: string | null;
  payload_type: string;
  data: unknown;
  metadata: Record<string, unknown>;
  expires_at: string | null;
  created_at: string;
};

export class TopShelfPlatformError extends Error {
  constructor(public readonly status: number, code: string) { super(code); }
}

export class TopShelfPlatform {
  private readonly base: string;
  constructor(baseURL: string, private readonly token: TokenProvider) {
    const url = new URL(baseURL);
    if (!secureURL(url) || url.search || url.hash) throw new Error("Platform API URL must use HTTPS");
    this.base = url.href.replace(/\/+$/, "");
  }

  private async call<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers = new Headers(options.headers);
    headers.set("Authorization", "Bearer " + await this.token());
    if (options.body) headers.set("Content-Type", "application/json");
    const response = await fetch(this.base + path, {
      ...options, headers, credentials: "omit", cache: "no-store", redirect: "error",
    });
    const body = response.status === 204 ? undefined : await response.json().catch(() => undefined);
    if (!response.ok) throw new TopShelfPlatformError(response.status, body?.error ?? "request_failed");
    return body as T;
  }

  me() {
    return this.call<{
      username: string | null;
      communities: { slug: string; name: string; role: "owner" | "admin" | "member" }[];
    }>("/me");
  }

  send(community: string, payload: TransferInput, idempotencyKey: string) {
    return this.call<{ transfer_id: string; expires_at: string | null; replayed: boolean }>(
      "/communities/" + encodeURIComponent(community) + "/transfer",
      { method: "POST", headers: { "Idempotency-Key": idempotencyKey }, body: JSON.stringify(payload) },
    );
  }

  poll(community: string, options: { since?: string; limit?: number } = {}) {
    const query = new URLSearchParams();
    if (options.since) query.set("since", options.since);
    if (options.limit) query.set("limit", String(options.limit));
    return this.call<{ transfers: Transfer[]; has_more: boolean }>(
      "/communities/" + encodeURIComponent(community) + "/transfers?" + query,
    );
  }

  acknowledge(transferId: string) {
    return this.call<void>("/transfers/" + encodeURIComponent(transferId) + "/ack", { method: "POST" });
  }
}

export type IdentityClient = {
  authorizationEndpoint: string;
  tokenEndpoint: string;
  clientId: string;
  redirectUri: string;
  resource: string;
  scope?: string;
};

type PendingSignIn = { state: string; verifier: string };

function secureURL(url: URL) {
  return !url.username && !url.password && (url.protocol === "https:" || (
    url.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(url.hostname)
  ));
}

function base64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Open authorizationURL in the system browser and retain pending until the callback. */
export async function beginTopShelfSignIn(config: IdentityClient) {
  const authorizationURL = new URL(config.authorizationEndpoint);
  const redirect = new URL(config.redirectUri);
  if (!secureURL(authorizationURL) || !secureURL(redirect) || redirect.search || redirect.hash) {
    throw new Error("Invalid identity endpoint or callback");
  }
  const state = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const params = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: config.scope ?? "openid",
    resource: config.resource,
    state,
    code_challenge: base64url(new Uint8Array(digest)),
    code_challenge_method: "S256",
  });
  params.forEach((value, name) => authorizationURL.searchParams.set(name, value));
  return { authorizationURL, pending: { state, verifier } };
}

/** Consume pending once. Store the resulting user access token using platform secure storage. */
export async function completeTopShelfSignIn(config: IdentityClient, callbackURL: string, pending: PendingSignIn) {
  const callback = new URL(callbackURL);
  const expected = new URL(config.redirectUri);
  const tokenEndpoint = new URL(config.tokenEndpoint);
  if (!secureURL(tokenEndpoint) || !secureURL(callback) || callback.hash ||
      callback.origin !== expected.origin || callback.pathname !== expected.pathname ||
      callback.searchParams.getAll("state").length !== 1 || callback.searchParams.get("state") !== pending.state ||
      callback.searchParams.getAll("code").length !== 1 || callback.searchParams.has("error")) {
    throw new Error("Unexpected OAuth callback");
  }

  const result = await fetch(tokenEndpoint, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code", client_id: config.clientId,
      code: callback.searchParams.get("code")!, redirect_uri: config.redirectUri,
      code_verifier: pending.verifier, resource: config.resource,
    }),
    credentials: "omit", cache: "no-store", redirect: "error",
  });
  const body = await result.json().catch(() => null);
  if (!result.ok || typeof body?.access_token !== "string" || !/^bearer$/i.test(body?.token_type ?? "")) {
    throw new Error("OAuth exchange failed");
  }
  return body.access_token as string;
}
