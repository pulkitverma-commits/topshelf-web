export const runtime = "nodejs";

const clientId = process.env.TOPSHELF_GOOGLE_DESKTOP_CLIENT_ID?.trim() ||
  "233732592157-97jevep24j10se15n9mhi3gbjpdr33gt.apps.googleusercontent.com";
const clientSecret = process.env.TOPSHELF_GOOGLE_DESKTOP_CLIENT_SECRET?.trim();
const ready = Boolean(clientSecret && /^[\w.-]+\.apps\.googleusercontent\.com$/.test(clientId));

function json(value: object, status: number) {
  return Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
}

function validToken(value: unknown): value is string {
  return typeof value === "string" && value.length <= 4096 && /^[!-~]+$/.test(value);
}

export function GET() {
  return ready ? json({ googleClientId: clientId }, 200) : json({ error: "unavailable" }, 503);
}

export async function POST(request: Request) {
  if (!ready || !clientSecret) return json({ error: "unavailable" }, 503);

  const input = await request.json().catch(() => null);
  if (input?.client_id !== clientId) return json({ error: "invalid_client" }, 400);
  const params = new URLSearchParams({ client_id: clientId, client_secret: clientSecret });
  if (input.grant_type === "authorization_code") {
    const { code, redirect_uri, code_verifier } = input;
    const loopbackPort = typeof redirect_uri === "string" && /^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})\/oauth$/.exec(redirect_uri);
    if (!validToken(code) || !loopbackPort || Number(loopbackPort[1]) > 65535 ||
        typeof code_verifier !== "string" || !/^[A-Za-z0-9._~-]{43,128}$/.test(code_verifier)) {
      return json({ error: "invalid_request" }, 400);
    }
    params.set("code", code);
    params.set("redirect_uri", redirect_uri);
    params.set("code_verifier", code_verifier);
  } else if (input.grant_type === "refresh_token" && validToken(input.refresh_token)) {
    params.set("refresh_token", input.refresh_token);
  } else {
    return json({ error: "invalid_request" }, 400);
  }
  params.set("grant_type", input.grant_type);

  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", body: params, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(12_000),
    });
    const result = await response.json();
    if (result?.error === "invalid_client") return json({ error: "unavailable" }, 503);
    if (result?.error === "invalid_grant") return json({ error: "sign_in_required" }, 401);
    if (!response.ok || !validToken(result?.access_token) || !Number.isFinite(result.expires_in) || result.expires_in <= 0) {
      return json({ error: "drive_unavailable" }, 502);
    }
    const { access_token, expires_in, refresh_token } = result;
    return json({ access_token, expires_in, ...(validToken(refresh_token) && { refresh_token }) }, 200);
  } catch {
    return json({ error: "drive_unavailable" }, 502);
  }
}
