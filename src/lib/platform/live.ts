import { putUsername, username } from "./accounts";
import { canonicalJson, decrypt, encrypt, fingerprint, sameFingerprint, type LiveBinding, type SealedPayload } from "./crypto";
import { db, transaction } from "./db";
import { communityAppId, communityEmailKey } from "./google-community";
import { ApiError, invalid, matching } from "./http";
import type { Principal, User } from "./identity";
import { consumeRateLimit } from "./transfers";

export const UUID = "[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}";
const uuid = new RegExp("^" + UUID + "$");
const kinds = /^(clipboard|message|file|chat|chat_request)$/;
const presenceTime = "interval '18 seconds'";
const expires = "clock_timestamp() + " + presenceTime;

export function liveSession(request: Request, actor: Principal) {
  if (actor.app !== communityAppId()) throw new ApiError(403, "live_app_required");
  return matching(request.headers.get("x-topshelf-session"), uuid).toLowerCase();
}

export async function createLiveProfile(actor: Principal, body: Record<string, unknown>) {
  if (typeof body.display_name !== "string" || !body.display_name.trim()) return invalid();
  let photo: Buffer | undefined;
  if (body.avatar_jpeg !== undefined) {
    if (typeof body.avatar_jpeg !== "string" || body.avatar_jpeg.length > 16000) return invalid();
    photo = Buffer.from(body.avatar_jpeg, "base64");
    if (photo.length < 4 || !photo.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ||
        photo.toString("base64") !== body.avatar_jpeg) return invalid();
  }
  return putUsername(actor, { username: body.username, display_name: body.display_name }, photo);
}

export async function renew(user: User, actor: Principal, session: string, begin: boolean, discoverEmail = false) {
  const emailKey = discoverEmail ? actor.emailKey ?? null : null;
  const presence = begin ?
    "INSERT INTO topshelf_platform.live_presence AS active (user_id, app_id, session_id, expires_at, discovery_email_key) " +
    "VALUES ($1, $2, $3, " + expires + ", $4) ON CONFLICT (user_id, app_id) DO UPDATE SET " +
    "session_id = EXCLUDED.session_id, expires_at = EXCLUDED.expires_at, discovery_email_key = EXCLUDED.discovery_email_key " +
    "WHERE active.session_id = EXCLUDED.session_id OR active.expires_at <= clock_timestamp() RETURNING 1" :
    "UPDATE topshelf_platform.live_presence SET expires_at = " + expires + ", discovery_email_key = $4" +
    " WHERE user_id = $1 AND app_id = $2 AND session_id = $3 AND expires_at > clock_timestamp() RETURNING 1";
  const result = await db().query(
    "WITH active AS (" + presence + "), profile AS (" +
    "INSERT INTO topshelf_platform.community_directory AS directory (app_id,user_id,email_key) " +
    "SELECT $2,$1,$4 FROM active ON CONFLICT(app_id,user_id) DO UPDATE SET email_key=EXCLUDED.email_key " +
    "WHERE directory.email_key IS DISTINCT FROM EXCLUDED.email_key) SELECT 1 FROM active",
    [user.id, actor.app, session, emailKey],
  );
  if (!result.rowCount) throw new ApiError(409, begin ? "already_online" : "presence_expired");
}

export async function leave(user: User, actor: Principal, session: string) {
  await db().query(
    "DELETE FROM topshelf_platform.live_presence WHERE user_id = $1 AND app_id = $2 AND session_id = $3",
    [user.id, actor.app, session],
  );
}

type LiveRow = LiveBinding & SealedPayload & { sender_username: string; sender_display_name: string };
const activeSessionFilter = "p.user_id = $1 AND p.app_id = $2 AND p.session_id = $3 AND p.expires_at > clock_timestamp()";

function notBlocked(app: string, first: string, second: string) {
  return "NOT EXISTS(SELECT 1 FROM topshelf_platform.community_chats c " +
    "JOIN topshelf_platform.community_blocks b ON b.chat_id=c.id WHERE c.app_id=" + app +
    " AND c.first_user=LEAST(" + first + "," + second + ") AND c.second_user=GREATEST(" + first + "," + second + "))";
}

export async function legacyInbox(user: User, actor: Principal, session: string) {
  const inbox = await db().query<LiveRow>(
    "SELECT d.*, u.username AS sender_username, u.display_name AS sender_display_name " +
    "FROM topshelf_platform.live_deliveries d JOIN topshelf_platform.users u ON u.id = d.sender_user_id " +
    "JOIN topshelf_platform.live_presence s ON s.user_id = d.sender_user_id AND s.app_id = d.app_id " +
    "AND s.session_id = d.sender_session AND s.expires_at > clock_timestamp() " +
    "WHERE d.recipient_user_id = $1 AND d.app_id = $2 AND d.recipient_session = $3 " +
    "AND d.expires_at > clock_timestamp() AND d.consumed_at IS NULL " +
    "AND " + notBlocked("d.app_id", "d.sender_user_id", "d.recipient_user_id") + " " +
    "AND EXISTS (SELECT 1 FROM topshelf_platform.live_presence p WHERE " + activeSessionFilter + ") " +
    "ORDER BY d.created_at, d.id LIMIT 3",
    [user.id, actor.app, session],
  );
  return inbox.rows.map((row) => ({
    id: row.id, kind: row.payload_type, sender: row.sender_username, sender_name: row.sender_display_name,
    created_at_ms: row.created_at.getTime(), payload: decrypt(row, row).data,
  }));
}

export function liveSearch(request: Request) {
  const encoded = request.headers.get("x-topshelf-search");
  if (encoded === null) {
    const term = (new URL(request.url).searchParams.get("q") ?? "").trim().toLowerCase();
    if (term && !/^[a-z0-9_]{1,32}$/.test(term)) return invalid();
    return { term, mode: "username" as const };
  }
  let text: string;
  try { text = decodeURIComponent(encoded).trim().toLowerCase(); } catch { return invalid(); }
  if (text.length > 254 || /[\x00-\x1f\x7f]/.test(text)) return invalid();
  if (text.startsWith("@")) return { term: text.slice(1), mode: "username" as const };
  if (text.includes("@")) return { term: text, mode: "email" as const };
  return { term: text, mode: "name" as const };
}

export async function liveState(user: User, actor: Principal, session: string, search: ReturnType<typeof liveSearch>) {
  const values = [user.id, actor.app, session];
  const own = activeSessionFilter;
  const active = await db().query("SELECT 1 FROM topshelf_platform.live_presence p WHERE " + own, values);
  if (!active.rowCount) throw new ApiError(409, "presence_expired");
  let term: string | null = search.term;
  let condition = "left(u.username, length($4::text)) = $4";
  if (search.mode === "name") condition = "(" + condition + " OR strpos(lower(u.display_name), $4) > 0)";
  if (search.mode === "email") {
    term = actor.emailKey ? await communityEmailKey(term) : null;
    if (term) {
      const allowed = await db().query(
        "UPDATE topshelf_platform.live_presence AS p SET last_email_lookup = clock_timestamp() WHERE " + own +
        " AND (p.last_email_lookup IS NULL OR p.last_email_lookup <= clock_timestamp() - interval '1 second') RETURNING 1", values,
      );
      if (!allowed.rowCount) term = null;
    }
    condition = "p.discovery_email_key = $4";
  }
  const [online, inbox] = await Promise.all([
    db().query(
      "SELECT u.username, u.display_name, encode(u.live_avatar_jpeg, 'base64') AS avatar_jpeg FROM topshelf_platform.live_presence p " +
      "JOIN topshelf_platform.users u ON u.id = p.user_id WHERE p.app_id = $2 AND p.user_id <> $1 " +
      "AND p.expires_at > clock_timestamp() AND " + condition + " " +
      "AND " + notBlocked("p.app_id", "$1", "p.user_id") + " " +
      "AND EXISTS (SELECT 1 FROM topshelf_platform.live_presence p WHERE " + own + ") " +
      "ORDER BY u.username LIMIT 60",
      [...values, term],
    ),
    legacyInbox(user, actor, session),
  ]);
  return {
    ...(search.mode === "email" && { emailMatch: online.rows.length > 0 }),
    people: online.rows.map((person) => ({ ...person, avatar_jpeg: person.avatar_jpeg?.replace(/\s/g, "") ?? null })),
    incoming: inbox,
  };
}

function livePayload(kind: string, payload: unknown) {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) return invalid();
  const input = payload as Record<string, unknown>;
  if (kind === "chat_request") return {};
  if (kind === "file" || (kind === "clipboard" && input.bytes !== undefined)) {
    const { name, bytes } = input;
    if (typeof name !== "string" || !name.trim() || name.length > 240 || /[\\/\u0000-\u001f]/.test(name) ||
        typeof bytes !== "string" || bytes.length > 699_052 || !/^[A-Za-z0-9+/]*={0,2}$/.test(bytes)) return invalid();
    const decoded = Buffer.from(bytes, "base64");
    if (decoded.length > 524_288 || decoded.toString("base64") !== bytes) return invalid();
    if (kind === "clipboard" &&
        (name !== "Clipboard.png" || !decoded.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")))) return invalid();
    return { name, bytes };
  }
  if (typeof input.text !== "string" || !input.text.trim() || Buffer.byteLength(input.text) > 16_384) return invalid();
  return { text: input.text };
}

export async function deliver(user: User, actor: Principal, session: string, body: Record<string, unknown>) {
  const recipient = username(body.recipient);
  const kind = matching(body.kind, kinds);
  const id = matching(body.id, uuid).toLowerCase();
  const payload = livePayload(kind, body.payload);
  if (recipient === user.username) return invalid();

  await transaction(async (client) => {
    const result = await client.query<{ user_id: string; session_id: string; expires_at: Date }>(
      "SELECT p.user_id, p.session_id, p.expires_at FROM topshelf_platform.live_presence p " +
      "JOIN topshelf_platform.users u ON u.id = p.user_id " +
      "WHERE p.app_id = $1 AND (p.user_id = $2 OR u.username = $3) " +
      "ORDER BY p.user_id FOR UPDATE OF p", [actor.app, user.id, recipient],
    );
    const { rows: [clock] } = await client.query<{ now: Date }>("SELECT clock_timestamp() AS now");
    const now = clock.now;
    const sender = result.rows.find((row) => row.user_id === user.id && row.session_id === session && row.expires_at > now);
    if (!sender) throw new ApiError(409, "presence_expired");
    const receiver = result.rows.find((row) => row.user_id !== user.id && row.expires_at > now);
    if (!receiver) throw new ApiError(409, "recipient_offline");
    const pair = [user.id, receiver.user_id].sort();
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [JSON.stringify([actor.app, ...pair])]);
    const allowed = await client.query("SELECT 1 WHERE " + notBlocked("$1", "$2::uuid", "$3::uuid"), [actor.app, ...pair]);
    if (!allowed.rowCount) throw new ApiError(403, "contact_unavailable");

    const canonical = canonicalJson({ receiver: receiver.user_id, recipientSession: receiver.session_id, session, kind, payload });
    const replay = await client.query<{ sender_user_id: string; encryption_key_id: string; request_fingerprint: Buffer }>(
      "SELECT sender_user_id, encryption_key_id, request_fingerprint FROM topshelf_platform.live_deliveries WHERE id = $1",
      [id],
    );
    if (replay.rowCount) {
      const prior = replay.rows[0];
      if (prior.sender_user_id !== user.id || !sameFingerprint(prior.request_fingerprint, canonical, prior.encryption_key_id)) {
        throw new ApiError(409, "idempotency_conflict");
      }
      return;
    }
    await consumeRateLimit(client, user, actor);
    const binding: LiveBinding = {
      id, app_id: actor.app, sender_user_id: user.id, sender_session: session, recipient_user_id: receiver.user_id,
      recipient_session: receiver.session_id, payload_type: kind, created_at: now,
      expires_at: new Date(now.valueOf() + 45_000),
    };
    const sealed = encrypt(binding, { data: payload, metadata: {} });
    const inserted = await client.query(
      "INSERT INTO topshelf_platform.live_deliveries (id, app_id, sender_user_id, sender_session, recipient_user_id, " +
      "recipient_session, payload_type, created_at, expires_at, encryption_key_id, nonce, auth_tag, encrypted_payload, request_fingerprint) " +
      "VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) ON CONFLICT (id) DO NOTHING RETURNING 1",
      [id, actor.app, user.id, session, receiver.user_id, receiver.session_id, kind, now, binding.expires_at,
        sealed.encryption_key_id, sealed.nonce, sealed.auth_tag, sealed.encrypted_payload, fingerprint(canonical, sealed.encryption_key_id)],
    );
    if (!inserted.rowCount) throw new ApiError(409, "idempotency_conflict");
  });
}

export async function acknowledgeLive(user: User, actor: Principal, session: string, id: string) {
  await db().query(
    "UPDATE topshelf_platform.live_deliveries SET consumed_at = clock_timestamp(), encrypted_payload = ''::bytea " +
    "WHERE id = $4 AND recipient_user_id = $1 AND app_id = $2 AND recipient_session = $3 AND consumed_at IS NULL " +
    "AND EXISTS (SELECT 1 FROM topshelf_platform.live_presence WHERE user_id = $1 AND app_id = $2 " +
    "AND session_id = $3 AND expires_at > clock_timestamp())",
    [user.id, actor.app, session, id],
  );
}
