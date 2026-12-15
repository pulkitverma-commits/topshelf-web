import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { lookup } from "node:dns/promises";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import ipaddr from "ipaddr.js";
import { requireManager } from "./accounts";
import { db, transaction } from "./db";
import { ApiError, invalid } from "./http";
import type { Principal, User } from "./identity";

type Webhook = { url: URL; secret: Buffer };

function configuredWebhook(app: string): Webhook | undefined {
  const raw = process.env.TOPSHELF_PLATFORM_WEBHOOKS_JSON;
  if (!raw) return undefined;
  const entries = JSON.parse(raw);
  if (!entries || typeof entries !== "object" || !Object.hasOwn(entries, app)) return undefined;
  const config = entries[app];
  if (typeof config?.url !== "string" || typeof config?.secret !== "string" ||
      !/^[A-Za-z0-9+/]{43}=$/.test(config.secret)) throw new Error("Invalid webhook configuration");
  const url = new URL(config.url);
  if (url.protocol !== "https:" || url.username || url.password || url.port || url.hash || url.search ||
      !url.hostname.includes(".") || isIP(url.hostname)) throw new Error("Invalid webhook endpoint");
  const secret = Buffer.from(config.secret, "base64");
  if (secret.length !== 32 || secret.toString("base64") !== config.secret) throw new Error("Invalid webhook secret");
  return { url, secret };
}

export async function setWebhook(user: User, principal: Principal, slug: string, body: Record<string, unknown>) {
  const enabled = body.enabled ?? true;
  if (typeof enabled !== "boolean") return invalid();
  const config = enabled ? configuredWebhook(principal.app) : undefined;
  if (enabled && (!config || body.url !== config.url.href)) {
    throw new ApiError(403, "webhook_endpoint_not_approved");
  }

  await transaction(async (client) => {
    const manager = await requireManager(client, user, slug);
    if (!enabled) {
      await client.query("DELETE FROM topshelf_platform.webhooks WHERE community_id = $1 AND app_id = $2",
        [manager.community_id, principal.app]);
      return;
    }
    const grant = await client.query(
      "SELECT 1 FROM topshelf_platform.app_grants WHERE community_id = $1 AND app_id = $2 AND can_receive FOR SHARE",
      [manager.community_id, principal.app],
    );
    if (!grant.rowCount) throw new ApiError(403, "receive_not_allowed");
    await client.query(
      "INSERT INTO topshelf_platform.webhooks (community_id, app_id, url) VALUES ($1,$2,$3) " +
        "ON CONFLICT (community_id, app_id) DO UPDATE SET url = EXCLUDED.url, enabled = true",
      [manager.community_id, principal.app, config!.url.href],
    );
  });
  return { app: principal.app, url: config?.url.href ?? null, enabled };
}

function isPublicAddress(address: string) {
  // process unwraps IPv4-mapped IPv6 before checking the address range.
  return ipaddr.process(address).range() === "unicast";
}

async function sendNotification(config: Webhook, id: string, slug: string) {
  const payload = JSON.stringify({ id, type: "transfers.available", community: slug });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac("sha256", config.secret).update(timestamp + "." + payload).digest("hex");

  let timeout: ReturnType<typeof setTimeout> | undefined;
  const addresses = await Promise.race([
    lookup(config.url.hostname, { all: true }),
    new Promise<never>((_, reject) => { timeout = setTimeout(() => reject(new Error("Webhook DNS timeout")), 2_000); }),
  ]).finally(() => clearTimeout(timeout));

  if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
    throw new Error("Webhook DNS resolved to an address that is not public");
  }
  const target = addresses[0];
  return new Promise<void>((resolve, reject) => {
    // Pin the checked IP to the socket while TLS still verifies the registered hostname.
    const request = httpsRequest({
      hostname: target.address,
      family: target.family,
      servername: config.url.hostname,
      port: 443,
      path: config.url.pathname,
      method: "POST",
      rejectUnauthorized: true,
      signal: AbortSignal.timeout(4_000),
      headers: {
        Host: config.url.hostname,
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(payload),
        "X-TopShelf-Event": id,
        "X-TopShelf-Timestamp": timestamp,
        "X-TopShelf-Signature": "v1=" + signature,
      },
    }, (response) => {
      response.destroy();
      if (response.statusCode && response.statusCode >= 200 && response.statusCode < 300) resolve();
      else reject(new Error("Webhook delivery rejected"));
    });
    request.on("error", reject);
    request.end(payload);
  });
}

const MAX_ATTEMPTS = 8;

async function deliver(event: { id: string; attempts: number }) {
  const { rows } = await db().query<{ slug: string; app_id: string; url: string }>(
    "SELECT c.slug, o.app_id, w.url FROM topshelf_platform.webhook_outbox o " +
    "JOIN topshelf_platform.communities c ON c.id = o.community_id " +
    "JOIN topshelf_platform.webhooks w ON w.community_id = o.community_id AND w.app_id = o.app_id " +
    "JOIN topshelf_platform.app_grants g ON g.community_id = o.community_id AND g.app_id = o.app_id " +
    "JOIN topshelf_platform.apps a ON a.id = o.app_id " +
    "JOIN topshelf_platform.transfers t ON t.id = o.transfer_id " +
    "WHERE o.id = $1 AND o.attempts = $2 AND o.lease_until > clock_timestamp() AND w.enabled " +
    "AND a.active AND g.can_receive AND t.recipient_user_id IS NULL " +
    "AND (t.target_app IS NULL OR t.target_app = o.app_id) " +
    "AND (g.receive_types IS NULL OR t.payload_type = ANY(g.receive_types)) " +
    "AND (t.expires_at IS NULL OR t.expires_at > clock_timestamp())",
    [event.id, event.attempts],
  );
  const row = rows[0];
  const config = row ? configuredWebhook(row.app_id) : undefined;
  const retryAfter = Math.min(3_600, 15 * 2 ** (event.attempts - 1));
  let delivered = false;
  let terminal = !row || !config || config.url.href !== row.url;
  if (!terminal && row && config) {
    try {
      await sendNotification(config, event.id, row.slug);
      delivered = true;
    } catch {
      terminal = event.attempts >= MAX_ATTEMPTS;
    }
  }

  await db().query(
    "UPDATE topshelf_platform.webhook_outbox SET lease_until = NULL, " +
      "delivered_at = CASE WHEN $3 THEN clock_timestamp() ELSE NULL END, " +
      "failed_at = CASE WHEN $4 THEN clock_timestamp() ELSE NULL END, " +
      "available_at = clock_timestamp() + make_interval(secs => $5) " +
      "WHERE id = $1 AND attempts = $2 AND delivered_at IS NULL AND failed_at IS NULL",
    [event.id, event.attempts, delivered, terminal, retryAfter],
  );
  return delivered ? "delivered" : terminal ? "failed" : "deferred";
}

export async function dispatchWebhooks(request: Request) {
  const secret = process.env.TOPSHELF_WEBHOOK_DISPATCH_TOKEN;
  if (!secret || secret.length < 32) throw new ApiError(503, "platform_unavailable");
  const candidate = request.headers.get("authorization") ?? "";
  const hash = (value: string) => createHash("sha256").update(value).digest();
  if (!timingSafeEqual(hash(candidate), hash("Bearer " + secret))) throw new ApiError(401, "authentication_required");

  // A crashed final attempt becomes terminal after its lease expires.
  await db().query(
    "UPDATE topshelf_platform.webhook_outbox SET failed_at = clock_timestamp(), lease_until = NULL " +
      "WHERE attempts >= $1 AND delivered_at IS NULL AND failed_at IS NULL " +
      "AND (lease_until IS NULL OR lease_until <= clock_timestamp())",
    [MAX_ATTEMPTS],
  );
  const { rows } = await db().query<{ id: string; attempts: number }>(
    "WITH ready AS (SELECT id FROM topshelf_platform.webhook_outbox " +
    "WHERE delivered_at IS NULL AND failed_at IS NULL AND attempts < $1 AND available_at <= clock_timestamp() " +
    "AND (lease_until IS NULL OR lease_until <= clock_timestamp()) " +
    "ORDER BY available_at, id LIMIT 5 FOR UPDATE SKIP LOCKED) " +
    "UPDATE topshelf_platform.webhook_outbox o SET attempts = attempts + 1, " +
    "lease_until = clock_timestamp() + interval '30 seconds' FROM ready WHERE o.id = ready.id RETURNING o.id, o.attempts",
    [MAX_ATTEMPTS],
  );
  const results = await Promise.all(rows.map(deliver));
  return {
    claimed: rows.length,
    delivered: results.filter((result) => result === "delivered").length,
    deferred: results.filter((result) => result === "deferred").length,
    failed: results.filter((result) => result === "failed").length,
  };
}
