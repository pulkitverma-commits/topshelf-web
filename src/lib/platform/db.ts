import { Pool, type PoolClient } from "pg";
import { ApiError } from "./http";

let singleton: Pool | undefined;

export function db(): Pool {
  if (singleton) return singleton;
  const dsn = process.env.TOPSHELF_PLATFORM_DATABASE_URL;
  if (!dsn) throw new ApiError(503, "platform_unavailable");

  const url = new URL(dsn);
  if (!["postgres:", "postgresql:"].includes(url.protocol)) throw new Error("Invalid platform database URL");
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const requireTLS = process.env.NODE_ENV === "production" || !local;
  // pg reads connection-string TLS options after the programmatic ones.
  if ([...url.searchParams.keys()].some((key) => key.startsWith("ssl") || key === "uselibpqcompat")) {
    throw new Error("Use TOPSHELF_PLATFORM_DATABASE_CA rather than URL TLS options");
  }
  const ca = process.env.TOPSHELF_PLATFORM_DATABASE_CA;
  singleton = new Pool({
    connectionString: dsn,
    ssl: requireTLS ? { rejectUnauthorized: true, ...(ca ? { ca } : {}) } : false,
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 4_000,
    statement_timeout: 8_000,
    lock_timeout: 5_000,
  });
  singleton.on("error", () => console.error("TopShelf Platform idle database connection closed"));
  return singleton;
}

export async function transaction<T>(run: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db().connect();
  try {
    await client.query("BEGIN");
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
