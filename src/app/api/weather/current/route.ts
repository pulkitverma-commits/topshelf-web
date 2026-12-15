import { unstable_cache } from "next/cache";

export const runtime = "nodejs";
export const preferredRegion = "iad1";

const cacheSeconds = 30 * 60;
const provider = "https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/";
const cityPattern = /^[\p{L}\p{M}\p{N} .,()'’\u2013-]+$/u;

class WeatherError extends Error {
  constructor(readonly status: number, readonly code: string, readonly retryAfter?: string) {
    super(code);
  }
}

function cityName(value: string | null) {
  const city = value?.normalize("NFC").trim().replace(/\s+/gu, " ") ?? "";
  return city.length <= 120 && cityPattern.test(city) && /[\p{L}\p{N}]/u.test(city) ? city : "";
}

function coordinate(value: string | null, limit: number) {
  if (!value?.trim()) return null;
  const degrees = Number(value);
  return Number.isFinite(degrees) && Math.abs(degrees) <= limit ? degrees.toFixed(1) : null;
}

function automaticPlace(headers: Headers) {
  let city = headers.get("x-vercel-ip-city");
  if (city) {
    try { city = decodeURIComponent(city); } catch { city = null; }
  }
  const label = cityName([cityName(city), cityName(headers.get("x-vercel-ip-country"))].filter(Boolean).join(", "));
  const lat = coordinate(headers.get("x-vercel-ip-latitude"), 90);
  const lon = coordinate(headers.get("x-vercel-ip-longitude"), 180);
  if (lat !== null && lon !== null) return { query: `${lat},${lon}`, label: cityName(city) ? label : "Near you" };
  if (cityName(city)) return { query: label.toLowerCase(), label };
  throw new WeatherError(422, "location_unavailable");
}

const currentWeather = unstable_cache(async (place: string, _timeBucket: number) => {
  const url = new URL(encodeURIComponent(place), provider);
  url.search = new URLSearchParams({
    unitGroup: "metric", include: "current", elements: "temp,conditions,icon,aqius",
    contentType: "json", appid: "topshelf", source: "llms",
  }).toString();
  const response = await fetch(url, {
    headers: { Accept: "application/json", "Accept-Encoding": "gzip" },
    redirect: "error",
    signal: AbortSignal.timeout(9500),
  });
  if (response.status === 429) {
    const retry = response.headers.get("retry-after");
    throw new WeatherError(429, "weather_busy", retry && /^\d{1,6}$/.test(retry) ? retry : "900");
  }
  if (response.status === 400 || response.status === 404) throw new WeatherError(404, "city_not_found");
  if (!response.ok) throw new WeatherError(503, "weather_unavailable");

  const data = await response.json();
  const current = data?.currentConditions;
  if (typeof current?.temp !== "number" || !Number.isFinite(current.temp)) throw new WeatherError(503, "weather_unavailable");
  return {
    city: typeof data.resolvedAddress === "string" ? data.resolvedAddress.slice(0, 120) : place,
    temperatureC: current.temp,
    conditions: typeof current.conditions === "string" && current.conditions.trim() ? current.conditions.slice(0, 90) : "Current weather",
    icon: typeof current.icon === "string" ? current.icon.slice(0, 30) : "partly-cloudy-day",
    aqi: typeof current.aqius === "number" && Number.isFinite(current.aqius) && current.aqius >= 0 ? Math.round(current.aqius) : null,
  };
}, ["topshelf-visual-crossing-current-v1"], { revalidate: cacheSeconds });

export async function GET(request: Request) {
  const cacheControl = { "Cache-Control": "private, no-store" };
  try {
    const rawCity = new URL(request.url).searchParams.get("city");
    const city = cityName(rawCity);
    if (rawCity !== null && !city) throw new WeatherError(400, "invalid_city");
    const place = city ? { query: city.toLowerCase(), label: null } : automaticPlace(request.headers);
    const result = await currentWeather(place.query, Math.floor(Date.now() / (cacheSeconds * 1000)));
    return Response.json({ ...result, city: place.label ?? result.city }, { headers: cacheControl });
  } catch (error) {
    const failure = error instanceof WeatherError ? error : new WeatherError(503, "weather_unavailable");
    return Response.json({ error: failure.code }, {
      status: failure.status,
      headers: { ...cacheControl, ...(failure.retryAfter ? { "Retry-After": failure.retryAfter } : {}) },
    });
  }
}
