import { unstable_cache } from "next/cache";

export const runtime = "nodejs";
export const preferredRegion = "iad1";

const cacheSeconds = 30 * 60;
const legacyProvider = "https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/";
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
  if (lat !== null && lon !== null) return { query: `${lat},${lon}`, label: cityName(city) ? label : "Near you", coordinates: { lat, lon } };
  if (cityName(city)) return { query: label.toLowerCase(), label, coordinates: null };
  throw new WeatherError(422, "location_unavailable");
}

const currentWeather = unstable_cache(async (place: string, _timeBucket: number) => {
  const url = new URL(encodeURIComponent(place), legacyProvider);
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

async function openWeather(path: string, parameters: Record<string, string>) {
  const key = process.env.TOPSHELF_OPENWEATHER_API_KEY?.trim();
  if (!key) throw new WeatherError(503, "weather_unavailable");

  const url = new URL(path, "https://api.openweathermap.org");
  url.search = new URLSearchParams({ ...parameters, appid: key }).toString();
  const response = await fetch(url, {
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(6500),
  });
  if (response.status === 429) {
    const retry = response.headers.get("retry-after");
    throw new WeatherError(429, "weather_busy", retry && /^\d{1,6}$/.test(retry) ? retry : "900");
  }
  if (!response.ok) throw new WeatherError(503, "weather_unavailable");
  return response.json();
}

const geocodeCity = unstable_cache(async (query: string) => {
  const matches = await openWeather("/geo/1.0/direct", { q: query, limit: "1" });
  if (!Array.isArray(matches)) throw new WeatherError(503, "weather_unavailable");
  const location = matches[0];
  if (!location) return null;
  const lat = typeof location.lat === "number" ? coordinate(String(location.lat), 90) : null;
  const lon = typeof location.lon === "number" ? coordinate(String(location.lon), 180) : null;
  if (lat === null || lon === null) throw new WeatherError(503, "weather_unavailable");
  const label = [location.name, location.country]
    .filter((value): value is string => typeof value === "string" && Boolean(cityName(value)))
    .join(", ");
  return { lat, lon, label };
}, ["topshelf-openweather-geocoding-v1"], { revalidate: 7 * 24 * 60 * 60 });

function weatherIcon(code: string) {
  switch (code) {
    case "01d": return "clear-day";
    case "01n": return "clear-night";
    case "02n": return "partly-cloudy-night";
    case "03d": case "03n": case "04d": case "04n": return "cloudy";
    case "09d": case "09n": case "10d": case "10n": return "rain";
    case "11d": case "11n": return "thunder";
    case "13d": case "13n": return "snow";
    case "50d": case "50n": return "fog";
    default: return "partly-cloudy-day";
  }
}

const currentOpenWeather = unstable_cache(async (lat: string, lon: string, _timeBucket: number) => {
  const [weather, pollution] = await Promise.all([
    openWeather("/data/2.5/weather", { lat, lon, units: "metric" }),
    openWeather("/data/2.5/air_pollution", { lat, lon }).catch(() => null),
  ]);
  const temperatureC = weather?.main?.temp;
  if (typeof temperatureC !== "number" || !Number.isFinite(temperatureC)) {
    throw new WeatherError(503, "weather_unavailable");
  }

  const city = typeof weather.name === "string" ? cityName(weather.name) : "";
  const country = typeof weather.sys?.country === "string" ? cityName(weather.sys.country) : "";
  const condition = weather.weather?.[0];
  const description = typeof condition?.description === "string" ? condition.description.trim().slice(0, 90) : "";
  const aqi = pollution?.list?.[0]?.main?.aqi;
  return {
    provider: "openweather",
    city: [city, country].filter(Boolean).join(", "),
    temperatureC,
    conditions: description ? description[0].toUpperCase() + description.slice(1) : "Current weather",
    icon: weatherIcon(condition?.icon),
    aqi: Number.isInteger(aqi) && aqi >= 1 && aqi <= 5 ? aqi : null,
  };
}, ["topshelf-openweather-current-v1"], { revalidate: cacheSeconds });

export async function GET(request: Request) {
  const cacheControl = { "Cache-Control": "private, no-store" };
  try {
    const params = new URL(request.url).searchParams;
    const rawCity = params.get("city");
    const city = cityName(rawCity);
    if (rawCity !== null && !city) throw new WeatherError(400, "invalid_city");
    const place = city ? { query: city.toLowerCase(), label: null, coordinates: null } : automaticPlace(request.headers);
    const timeBucket = Math.floor(Date.now() / (cacheSeconds * 1000));
    if (params.get("provider") === "openweather") {
      const location = place.coordinates ?? await geocodeCity(place.query.replace(/\s*,\s*/g, ","));
      if (!location) throw new WeatherError(404, "city_not_found");
      const reading = await currentOpenWeather(location.lat, location.lon, timeBucket);
      const resolvedCity = "label" in location ? location.label : "";
      return Response.json({
        ...reading,
        city: place.label ?? (resolvedCity || reading.city || city),
      }, { headers: cacheControl });
    }

    const result = await currentWeather(place.query, timeBucket);
    return Response.json({ ...result, city: place.label ?? result.city }, { headers: cacheControl });
  } catch (error) {
    const failure = error instanceof WeatherError ? error : new WeatherError(503, "weather_unavailable");
    return Response.json({ error: failure.code }, {
      status: failure.status,
      headers: { ...cacheControl, ...(failure.retryAfter ? { "Retry-After": failure.retryAfter } : {}) },
    });
  }
}
