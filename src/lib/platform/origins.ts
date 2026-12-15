import { ApiError } from "./http";

let configured: Map<string, Set<string>> | undefined;

function origins() {
  if (configured) return configured;
  const raw: unknown = JSON.parse(process.env.TOPSHELF_PLATFORM_WEB_ORIGINS_JSON ?? "{}");
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Invalid app origins");
  const parsed = new Map<string, Set<string>>();
  for (const [app, values] of Object.entries(raw)) {
    if (!Array.isArray(values)) throw new Error("Invalid app origins");
    const allowed = new Set<string>();
    for (const value of values) {
      if (typeof value !== "string") throw new Error("Invalid app origin");
      const url = new URL(value);
      const loopback = process.env.NODE_ENV !== "production" && ["127.0.0.1", "[::1]"].includes(url.hostname);
      if (url.origin !== value || (url.protocol !== "https:" && !(loopback && url.protocol === "http:"))) {
        throw new Error("App origins require an exact HTTPS origin");
      }
      allowed.add(value);
    }
    parsed.set(app, allowed);
  }
  configured = parsed;
  return parsed;
}

export function approvedOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin === new URL(request.url).origin) return null;
  if (![...origins().values()].some((allowed) => allowed.has(origin))) throw new ApiError(403, "origin_not_allowed");
  return origin;
}

export function requireAppOrigin(origin: string | null, app: string) {
  if (origin && !origins().get(app)?.has(origin)) throw new ApiError(403, "origin_not_allowed");
}

export function withOrigin(response: Response, origin: string | null) {
  if (!origin) return response;
  response.headers.set("Access-Control-Allow-Origin", origin);
  response.headers.append("Vary", "Origin");
  response.headers.set("Access-Control-Expose-Headers", "Retry-After");
  return response;
}
