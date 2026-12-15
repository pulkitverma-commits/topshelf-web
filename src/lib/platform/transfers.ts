import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { requireMembership, username } from "./accounts";
import { canonicalJson, decrypt, encrypt, fingerprint, sameFingerprint, type SealedPayload } from "./crypto";
import { transaction } from "./db";
import { ApiError, APP_ID, invalid, matching, PAYLOAD_TYPE } from "./http";
import type { Principal, User } from "./identity";

const SENDS_PER_MINUTE = 60;
const DEFAULT_TTL_SECONDS = 7 * 86_400;
const MAX_TTL_SECONDS = 30 * 86_400;
const MAX_PAGE_BYTES = 3_000_000;
const IDEMPOTENCY_KEY = /^[A-Za-z0-9._~-]{1,128}$/;

async function hasGrant(client: PoolClient, community: string, app: string,
                        direction: "send" | "receive", type: string | null) {
  const { rowCount } = await client.query(
    "SELECT 1 FROM topshelf_platform.app_grants g JOIN topshelf_platform.apps a ON a.id = g.app_id " +
    "WHERE g.community_id = $1 AND g.app_id = $2 AND a.active AND " +
    "(($3 = 'send' AND g.can_send AND ($4::text IS NULL OR g.send_types IS NULL OR $4 = ANY(g.send_types))) OR " +
    " ($3 = 'receive' AND g.can_receive AND ($4::text IS NULL OR g.receive_types IS NULL OR $4 = ANY(g.receive_types)))) " +
    "FOR SHARE OF g, a",
    [community, app, direction, type],
  );
  return Boolean(rowCount);
}

function transferInput(body: Record<string, unknown>) {
  const payloadType = matching(body.payload_type, PAYLOAD_TYPE);
  if (!Object.hasOwn(body, "data")) return invalid();
  const targetApp = body.target_app == null ? null : matching(body.target_app, APP_ID);
  const recipient = body.recipient_username == null ? null : username(body.recipient_username);
  const ttl = body.expires_in_seconds ?? DEFAULT_TTL_SECONDS;
  if (typeof ttl !== "number" || !Number.isInteger(ttl) || ttl < 1 || ttl > MAX_TTL_SECONDS) return invalid();
  const metadata = body.metadata === undefined ? {} : body.metadata;
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return invalid();
  const envelope = { data: body.data, metadata: metadata as Record<string, unknown> };
  const canonical = canonicalJson({ payloadType, targetApp, recipient, ttl, ...envelope });
  return { payloadType, targetApp, recipient, ttl, envelope, canonical };
}

export async function consumeRateLimit(client: PoolClient, user: User, principal: Principal) {
  const result = await client.query(
    "INSERT INTO topshelf_platform.send_rate_limits AS rate (user_id, app_id, window_start, request_count) " +
    "VALUES ($1, $2, date_trunc('minute', clock_timestamp()), 1) " +
    "ON CONFLICT (user_id, app_id) DO UPDATE SET " +
    "request_count = CASE WHEN rate.window_start < EXCLUDED.window_start THEN 1 ELSE rate.request_count + 1 END, " +
    "window_start = GREATEST(rate.window_start, EXCLUDED.window_start) " +
    "WHERE rate.window_start < EXCLUDED.window_start OR rate.request_count < $3 RETURNING 1",
    [user.id, principal.app, SENDS_PER_MINUTE],
  );
  if (!result.rowCount) throw new ApiError(429, "send_rate_limited", { "Retry-After": "60" });
}

export async function sendTransfer(user: User, principal: Principal, slug: string, idempotency: string | null,
                                   body: Record<string, unknown>) {
  const idempotencyKey = matching(idempotency, IDEMPOTENCY_KEY);
  const input = transferInput(body);

  const result = await transaction(async (client) => {
    const { community_id: community } = await requireMembership(client, user, slug, true);
    if (!await hasGrant(client, community, principal.app, "send", input.payloadType)) {
      throw new ApiError(403, "send_not_allowed");
    }

    const lockKey = JSON.stringify([community, user.id, principal.app, idempotencyKey]);
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [lockKey]);
    const replay = await client.query<{ id: string; expires_at: Date | null; encryption_key_id: string; request_fingerprint: Buffer }>(
      "SELECT id, expires_at, encryption_key_id, request_fingerprint FROM topshelf_platform.transfers " +
      "WHERE community_id = $1 AND sender_user_id = $2 AND source_app = $3 AND idempotency_key = $4",
      [community, user.id, principal.app, idempotencyKey],
    );
    const existing = replay.rows[0];
    if (existing) {
      if (!sameFingerprint(existing.request_fingerprint, input.canonical, existing.encryption_key_id)) {
        throw new ApiError(409, "idempotency_conflict");
      }
      return { transfer_id: existing.id, expires_at: existing.expires_at, replayed: true };
    }

    await consumeRateLimit(client, user, principal);

    if (input.targetApp && !await hasGrant(client, community, input.targetApp, "receive", input.payloadType)) {
      return new ApiError(403, "target_app_not_allowed");
    }
    let recipientId: string | null = null;
    if (input.recipient) {
      const result = await client.query<{ id: string }>(
        "SELECT u.id FROM topshelf_platform.users u " +
        "JOIN topshelf_platform.memberships m ON m.user_id = u.id AND m.community_id = $1 " +
        "WHERE u.username = $2 FOR SHARE OF m",
        [community, input.recipient],
      );
      if (!result.rows[0]) return new ApiError(404, "recipient_not_found");
      recipientId = result.rows[0].id;
    }

    const clock = await client.query<{ now: Date }>("SELECT date_trunc('milliseconds', clock_timestamp()) AS now");
    const created = clock.rows[0].now;
    const binding = {
      id: randomUUID(), community_id: community, sender_user_id: user.id, recipient_user_id: recipientId,
      source_app: principal.app, target_app: input.targetApp, payload_type: input.payloadType,
      created_at: created, expires_at: new Date(created.getTime() + input.ttl * 1_000),
    };
    const sealed = encrypt(binding, input.envelope);

    await client.query(
      "INSERT INTO topshelf_platform.transfers " +
      "(id, community_id, sender_user_id, recipient_user_id, source_app, target_app, payload_type, " +
      "created_at, expires_at, encryption_key_id, nonce, auth_tag, encrypted_payload, idempotency_key, request_fingerprint) " +
      "VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)",
      [binding.id, community, user.id, recipientId, principal.app, input.targetApp, input.payloadType,
       created, binding.expires_at, sealed.encryption_key_id, sealed.nonce, sealed.auth_tag,
       sealed.encrypted_payload, idempotencyKey, fingerprint(input.canonical, sealed.encryption_key_id)],
    );
    await client.query(
      "INSERT INTO topshelf_platform.transfer_audit " +
      "(transfer_id, community_id, actor_user_id, actor_app, event, payload_type, target_app) " +
      "VALUES ($1,$2,$3,$4,'sent',$5,$6)",
      [binding.id, community, user.id, principal.app, input.payloadType, input.targetApp],
    );

    // App-level webhooks announce broadcast activity only. Directed transfers always require user polling.
    if (!recipientId) {
      await client.query(
        "INSERT INTO topshelf_platform.webhook_outbox (community_id, app_id, transfer_id) " +
        "SELECT w.community_id, w.app_id, $1 FROM topshelf_platform.webhooks w " +
        "JOIN topshelf_platform.app_grants g ON g.community_id = w.community_id AND g.app_id = w.app_id " +
        "JOIN topshelf_platform.apps a ON a.id = w.app_id " +
        "WHERE w.community_id = $2 AND w.enabled AND a.active AND g.can_receive " +
        "AND ($3::text IS NULL OR w.app_id = $3) AND (g.receive_types IS NULL OR $4 = ANY(g.receive_types))",
        [binding.id, community, input.targetApp, input.payloadType],
      );
    }
    return { transfer_id: binding.id, expires_at: binding.expires_at, replayed: false };
  });
  // Commit the quota charge even when recipient or target validation denied the send.
  if (result instanceof ApiError) throw result;
  return result;
}

// Bind both routes to live membership and an active, permitted OAuth client.
const readableFrom = " FROM topshelf_platform.transfers t " +
  "JOIN topshelf_platform.memberships m ON m.community_id = t.community_id AND m.user_id = $1 " +
  "JOIN topshelf_platform.app_grants g ON g.community_id = t.community_id AND g.app_id = $2 " +
  "JOIN topshelf_platform.apps a ON a.id = g.app_id ";
const readableWhere = " a.active AND g.can_receive AND (g.receive_types IS NULL OR t.payload_type = ANY(g.receive_types)) " +
  "AND (t.recipient_user_id IS NULL OR t.recipient_user_id = $1) " +
  "AND (t.target_app IS NULL OR t.target_app = $2) " +
  "AND t.created_at >= date_trunc('milliseconds', m.joined_at) " +
  "AND (t.expires_at IS NULL OR t.expires_at > clock_timestamp()) ";

type TransferRow = SealedPayload & {
  id: string;
  community_id: string;
  sender_user_id: string;
  recipient_user_id: string | null;
  source_app: string;
  target_app: string | null;
  payload_type: string;
  created_at: Date;
  expires_at: Date | null;
  sender_username: string;
  candidate_count: string;
};

export async function listTransfers(user: User, principal: Principal, slug: string, since: Date | null, limit: number) {
  return transaction(async (client) => {
    const { community_id: community } = await requireMembership(client, user, slug, true);
    if (!await hasGrant(client, community, principal.app, "receive", null)) {
      throw new ApiError(403, "receive_not_allowed");
    }
    const { rows } = await client.query<TransferRow>(
      "WITH candidates AS MATERIALIZED (" +
        "SELECT t.*, sender.username AS sender_username" + readableFrom +
        "JOIN topshelf_platform.users sender ON sender.id = t.sender_user_id " +
        "WHERE t.community_id = $3 AND " + readableWhere +
        "AND ($4::timestamptz IS NULL OR t.created_at >= $4) " +
        "AND NOT EXISTS (SELECT 1 FROM topshelf_platform.transfer_reads r " +
        "WHERE r.transfer_id = t.id AND r.user_id = $1 AND r.app_id = $2) " +
        "ORDER BY t.created_at, t.id LIMIT $5" +
      "), sized AS (" +
        "SELECT *, count(*) OVER () AS candidate_count, " +
        "sum(octet_length(encrypted_payload) + 512) OVER (ORDER BY created_at, id) AS bytes FROM candidates" +
      ") SELECT * FROM sized WHERE bytes <= $6 ORDER BY created_at, id LIMIT $7",
      [user.id, principal.app, community, since, limit + 1, MAX_PAGE_BYTES, limit],
    );
    const transfers = rows.map((row) => {
      const envelope = decrypt(row, row);
      return {
        id: row.id, community: slug, sender_username: row.sender_username,
        source_app: row.source_app, target_app: row.target_app, payload_type: row.payload_type,
        data: envelope.data, metadata: envelope.metadata, expires_at: row.expires_at, created_at: row.created_at,
      };
    });
    return { transfers, has_more: rows.length > 0 && Number(rows[0].candidate_count) > rows.length };
  });
}

export async function acknowledge(user: User, principal: Principal, transferId: string) {
  await transaction(async (client) => {
    const { rows } = await client.query<{ community_id: string; payload_type: string; target_app: string | null }>(
      "SELECT t.community_id, t.payload_type, t.target_app" + readableFrom +
      "WHERE t.id = $3 AND " + readableWhere + " FOR SHARE OF m, g, a",
      [user.id, principal.app, transferId],
    );
    const transfer = rows[0];
    if (!transfer) throw new ApiError(404, "transfer_not_found");
    const result = await client.query(
      "INSERT INTO topshelf_platform.transfer_reads (transfer_id, user_id, app_id) VALUES ($1,$2,$3) " +
      "ON CONFLICT DO NOTHING RETURNING 1",
      [transferId, user.id, principal.app],
    );
    if (result.rowCount) {
      await client.query(
        "INSERT INTO topshelf_platform.transfer_audit " +
        "(transfer_id, community_id, actor_user_id, actor_app, event, payload_type, target_app) " +
        "VALUES ($1,$2,$3,$4,'acknowledged',$5,$6)",
        [transferId, transfer.community_id, user.id, principal.app, transfer.payload_type, transfer.target_app],
      );
    }
  });
}
