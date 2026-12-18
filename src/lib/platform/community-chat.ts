import type { PoolClient } from "pg";
import { username } from "./accounts";
import { canonicalJson, decrypt, encrypt, fingerprint, sameFingerprint, seal, unseal, type ChatBinding, type SealedPayload } from "./crypto";
import { db, transaction } from "./db";
import { communityEmailKey } from "./google-community";
import { ApiError, invalid, matching } from "./http";
import type { Principal, User } from "./identity";
import { liveSearch, UUID } from "./live";
import { consumeRateLimit } from "./transfers";

export const maxChatFile = 3 * 1024 * 1024;
export const maxChatBody = Math.ceil(4 * maxChatFile / 3) + 24_576;
const uuid = new RegExp("^" + UUID + "$");
const retained = "m.created_at > clock_timestamp() - interval '30 days'";

type Chat = {
  id: string;
  first_user: string;
  second_user: string;
  requested_by: string;
  status: "new" | "pending" | "accepted" | "declined";
};
type Message = ChatBinding & SealedPayload & { sequence: string };
type Attachment = Message & { attachment_nonce: Buffer; attachment_tag: Buffer; encrypted_attachment: Buffer };

export async function requireChatPresence(user: User, actor: Principal, session: string) {
  const { rowCount } = await db().query(
    "SELECT 1 FROM topshelf_platform.live_presence " +
    "WHERE user_id=$1 AND app_id=$2 AND session_id=$3 AND expires_at > clock_timestamp()",
    [user.id, actor.app, session],
  );
  if (!rowCount) throw new ApiError(409, "presence_expired");
}

const onlineColumns =
  "u.username,u.display_name,replace(encode(u.live_avatar_jpeg,'base64'),chr(10),'') AS avatar_jpeg, " +
  "EXISTS (SELECT 1 FROM topshelf_platform.live_presence p WHERE p.app_id=$2 AND p.user_id=u.id " +
  "AND p.expires_at>clock_timestamp()) AS online";
const otherUser = "CASE WHEN c.first_user=$1 THEN c.second_user ELSE c.first_user END";
const readSequence = "CASE WHEN c.first_user=$1 THEN c.first_read ELSE c.second_read END";

export async function chatDirectory(user: User, actor: Principal, search: ReturnType<typeof liveSearch>) {
  const { mode } = search;
  let term: string | null = search.term;
  if (mode === "email") {
    term = actor.emailKey ? await communityEmailKey(search.term) : null;
    if (!term) return [];
    const rate = await db().query(
      "UPDATE topshelf_platform.community_directory SET last_email_lookup=clock_timestamp() WHERE user_id=$1 AND app_id=$2 " +
      "AND (last_email_lookup IS NULL OR last_email_lookup < clock_timestamp()-interval '1 second') RETURNING 1",
      [user.id, actor.app],
    );
    if (!rate.rowCount) return [];
  }
  const usernameMatch = "left(u.username,length($3::text))=$3";
  const filter = mode === "email" ? "d.email_key=$3" : mode === "username" ? usernameMatch :
    "(" + usernameMatch + " OR strpos(lower(u.display_name),$3)>0)";
  const { rows } = await db().query(
    "SELECT " + onlineColumns + " FROM topshelf_platform.community_directory d " +
    "JOIN topshelf_platform.users u ON u.id=d.user_id WHERE d.app_id=$2 AND d.user_id<>$1 AND " + filter +
    " AND NOT EXISTS (SELECT 1 FROM topshelf_platform.community_chats c JOIN topshelf_platform.community_blocks b ON b.chat_id=c.id" +
    " WHERE c.app_id=$2 AND c.first_user=LEAST(d.user_id,$1) AND c.second_user=GREATEST(d.user_id,$1))" +
    " ORDER BY (u.username=$3) DESC,u.username LIMIT 60",
    [user.id, actor.app, term],
  );
  return rows;
}

export async function chatList(user: User, actor: Principal, selectedPeer?: string) {
  const { rows } = await db().query(
    "SELECT " + onlineColumns + ", c.status, c.requested_by=$1 AS requested_by_me, " +
    "EXISTS (SELECT 1 FROM topshelf_platform.community_blocks b WHERE b.chat_id=c.id AND b.user_id=$1) AS blocked, " +
    "COALESCE(unread.total,0)::int AS unread_count, unread.id AS unread_id, unread.kind AS unread_kind, " +
    "(extract(epoch FROM c.last_activity)*1000)::float8 AS updated_at_ms " +
    "FROM topshelf_platform.community_chats c JOIN topshelf_platform.users u ON u.id=(" + otherUser + ") " +
    "LEFT JOIN LATERAL (SELECT m.id,m.kind,count(*) OVER () AS total FROM topshelf_platform.community_messages m " +
    "WHERE m.chat_id=c.id AND m.sender_user_id<>$1 AND m.sequence>(" + readSequence + ") AND " + retained +
    " ORDER BY m.sequence DESC LIMIT 1) unread ON c.status<>'declined' " +
    "AND NOT EXISTS(SELECT 1 FROM topshelf_platform.community_blocks b WHERE b.chat_id=c.id) " +
    "WHERE c.app_id=$2 AND ($1=c.first_user OR $1=c.second_user) " +
    "AND (c.status<>'new' OR EXISTS(SELECT 1 FROM topshelf_platform.community_blocks b WHERE b.chat_id=c.id AND b.user_id=$1)) " +
    "AND (NOT EXISTS(SELECT 1 FROM topshelf_platform.community_blocks b WHERE b.chat_id=c.id AND b.user_id<>$1) " +
    "OR EXISTS(SELECT 1 FROM topshelf_platform.community_blocks b WHERE b.chat_id=c.id AND b.user_id=$1)) " +
    "ORDER BY (u.username=$3) DESC,c.last_activity DESC,c.id LIMIT 80",
    [user.id, actor.app, selectedPeer ?? ""],
  );
  return rows.sort((a, b) => b.updated_at_ms - a.updated_at_ms);
}

async function peerId(client: PoolClient, user: User, actor: Principal, peer: string) {
  const { rows } = await client.query<{ id: string }>(
    "SELECT u.id FROM topshelf_platform.community_directory d JOIN topshelf_platform.users u ON u.id=d.user_id " +
    "WHERE d.app_id=$2 AND u.username=$3 AND u.id<>$1",
    [user.id, actor.app, peer],
  );
  if (!rows[0]) throw new ApiError(404, "recipient_not_found");
  return rows[0].id;
}

async function findChat(client: PoolClient, app: string, first: string, second: string) {
  const { rows } = await client.query<Chat>(
    "SELECT id,first_user,second_user,requested_by,status FROM topshelf_platform.community_chats " +
    "WHERE app_id=$1 AND first_user=$2 AND second_user=$3 FOR UPDATE", [app, first, second],
  );
  return rows[0];
}

function withPair<T>(user: User, actor: Principal, peer: string, run:
  (client: PoolClient, pair: [string, string, string], chat: Chat | undefined) => Promise<T>) {
  return transaction(async (client) => {
    const target = await peerId(client, user, actor, peer);
    const [first, second] = [user.id, target].sort();
    const pair: [string, string, string] = [actor.app, first, second];
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [JSON.stringify(pair)]);
    return run(client, pair, await findChat(client, ...pair));
  });
}

async function ensureChat(client: PoolClient, pair: [string, string, string], requester: string, chat?: Chat) {
  if (chat) return chat;
  const { rows } = await client.query<Chat>(
    "INSERT INTO topshelf_platform.community_chats(app_id,first_user,second_user,requested_by) " +
    "VALUES($1,$2,$3,$4) RETURNING id,first_user,second_user,requested_by,status", [...pair, requester],
  );
  return rows[0];
}

async function hasBlock(client: PoolClient, chatId: string) {
  return Boolean((await client.query("SELECT 1 FROM topshelf_platform.community_blocks WHERE chat_id=$1", [chatId])).rowCount);
}

function chatInput(body: Record<string, unknown>) {
  const peer = username(body.recipient);
  const id = matching(body.id, uuid).toLowerCase();
  const kind = matching(body.kind, /^(message|clipboard|file)$/);
  const input = body.payload as { name?: unknown; text?: unknown; bytes?: unknown } | undefined;
  if (!input || typeof input !== "object" || Array.isArray(input)) return invalid();
  const text = input.text;
  if (text !== undefined && (typeof text !== "string" || !text.trim() || Buffer.byteLength(text) > 16_384)) return invalid();
  if (kind === "file" || kind === "clipboard" && input.bytes !== undefined) {
    const { name, bytes } = input;
    if (typeof name !== "string" || !name.trim() || name === "." || name === ".." || name.length > 240 ||
        /[\\/\u0000-\u001f\u007f]/.test(name) || typeof bytes !== "string" || bytes.length > maxChatFile * 4 / 3) return invalid();
    const file = Buffer.from(bytes, "base64");
    if (file.toString("base64") !== bytes || file.length > maxChatFile || !file.length) return invalid();
    if (kind === "clipboard" &&
        (name !== "Clipboard.png" || !file.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")))) return invalid();
    return { peer, id, kind, payload: { name, size: file.length, ...(text && { text }) }, file, canonicalFile: bytes };
  }
  if (!text) return invalid();
  return { peer, id, kind, payload: { text }, file: null, canonicalFile: null };
}

export async function sendChatMessage(user: User, actor: Principal, body: Record<string, unknown>) {
  const input = chatInput(body);
  return withPair(user, actor, input.peer, async (client, pair, existing) => {
    const chat = await ensureChat(client, pair, user.id, existing);
    const canonical = canonicalJson({ chat: chat.id, kind: input.kind, payload: input.payload, file: input.canonicalFile });
    const { rows: [prior] } = await client.query<{ chat_id: string; sender_user_id: string; encryption_key_id: string; request_fingerprint: Buffer }>(
      "SELECT chat_id,sender_user_id,encryption_key_id,request_fingerprint FROM topshelf_platform.community_messages WHERE id=$1", [input.id],
    );
    if (prior) {
      if (prior.chat_id !== chat.id || prior.sender_user_id !== user.id ||
          !sameFingerprint(prior.request_fingerprint, canonical, prior.encryption_key_id)) throw new ApiError(409, "idempotency_conflict");
      return;
    }
    if (await hasBlock(client, chat.id) || chat.status === "declined") throw new ApiError(403, "contact_unavailable");
    if (chat.status === "pending") throw new ApiError(409, "request_pending");
    await consumeRateLimit(client, user, actor);
    const binding: ChatBinding = { id: input.id, chat_id: chat.id, sender_user_id: user.id, kind: input.kind, created_at: new Date() };
    const sealed = encrypt(binding, { data: input.payload, metadata: {} });
    const attachment = input.file ? seal({ ...binding, attachment: true }, input.file, sealed.encryption_key_id) : null;
    const { rowCount } = await client.query(
      "INSERT INTO topshelf_platform.community_messages " +
      "(id,chat_id,sender_user_id,kind,created_at,encryption_key_id,nonce,auth_tag,encrypted_payload,request_fingerprint," +
      "attachment_nonce,attachment_tag,encrypted_attachment) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)" +
      " ON CONFLICT(id) DO NOTHING",
      [input.id, chat.id, user.id, input.kind, binding.created_at, sealed.encryption_key_id, sealed.nonce,
        sealed.auth_tag, sealed.encrypted_payload, fingerprint(canonical, sealed.encryption_key_id),
        attachment?.nonce ?? null, attachment?.auth_tag ?? null, attachment?.encrypted_payload ?? null],
    );
    if (!rowCount) throw new ApiError(409, "idempotency_conflict");
    await client.query("UPDATE topshelf_platform.community_chats SET last_activity=clock_timestamp(), " +
      "requested_by=CASE WHEN status='new' THEN $2 ELSE requested_by END, " +
      "status=CASE WHEN status='new' THEN 'pending' ELSE status END WHERE id=$1", [chat.id, user.id]);
  });
}

const permittedMessage =
  "c.app_id=$2 AND (c.first_user=$1 OR c.second_user=$1) AND (c.status='accepted' OR " +
  "(c.status='pending' AND m.sender_user_id=$1)) AND " + retained +
  " AND NOT EXISTS(SELECT 1 FROM topshelf_platform.community_blocks b WHERE b.chat_id=c.id)";

export async function chatMessages(user: User, actor: Principal, peer: string, before: string | null) {
  if (before !== null) matching(before, /^[1-9][0-9]{0,17}$/);
  const { rows } = await db().query<Message>(
    "SELECT m.id,m.sequence,m.chat_id,m.sender_user_id,m.kind,m.created_at,m.encryption_key_id,m.nonce,m.auth_tag,m.encrypted_payload " +
    "FROM topshelf_platform.community_messages m JOIN topshelf_platform.community_chats c ON c.id=m.chat_id " +
    "JOIN topshelf_platform.users u ON u.id=(" + otherUser + ") WHERE " + permittedMessage +
    " AND u.username=$3 AND ($4::bigint IS NULL OR m.sequence<$4) ORDER BY m.sequence DESC LIMIT 31",
    [user.id, actor.app, peer, before],
  );
  const page = rows.slice(0, 30);
  return {
    before: rows.length > page.length ? page.at(-1)!.sequence : null,
    messages: page.reverse().map((row) => ({
      id: row.id, kind: row.kind, outgoing: row.sender_user_id === user.id,
      created_at_ms: row.created_at.getTime(), payload: decrypt(row, row).data,
    })),
  };
}

export async function chatAttachment(user: User, actor: Principal, id: string) {
  const { rows: [row] } = await db().query<Attachment>(
    "SELECT m.* FROM topshelf_platform.community_messages m JOIN topshelf_platform.community_chats c ON c.id=m.chat_id " +
    "WHERE " + permittedMessage + " AND m.id=$3 AND m.encrypted_attachment IS NOT NULL",
    [user.id, actor.app, id],
  );
  if (!row) throw new ApiError(404, "attachment_not_found");
  const data = unseal({ ...row, attachment: true }, { encryption_key_id: row.encryption_key_id, nonce: row.attachment_nonce,
    auth_tag: row.attachment_tag, encrypted_payload: row.encrypted_attachment });
  return { bytes: data.toString("base64") };
}

export async function readChat(user: User, actor: Principal, id: string) {
  // Acknowledging a visible row never marks a concurrently arriving row as read.
  await db().query(
    "UPDATE topshelf_platform.community_chats c SET first_read=CASE WHEN c.first_user=$1 " +
    "THEN GREATEST(c.first_read,m.sequence) ELSE c.first_read END, second_read=CASE WHEN c.second_user=$1 " +
    "THEN GREATEST(c.second_read,m.sequence) ELSE c.second_read END " +
    "FROM topshelf_platform.community_messages m WHERE m.chat_id=c.id AND m.id=$3 AND " + permittedMessage,
    [user.id, actor.app, id],
  );
}

export async function updateChat(user: User, actor: Principal, peer: string, body: Record<string, unknown>) {
  const action = matching(body.action, /^(accept|decline|block|unblock|report)$/);
  const reason = action === "report" ? matching(body.reason, /^(spam|abuse|unsafe_file)$/) : null;
  return withPair(user, actor, peer, async (client, pair, existing) => {
    if (!existing && action !== "block") throw new ApiError(404, "chat_not_found");
    const chat = await ensureChat(client, pair, user.id, existing);
    if (action === "block" || action === "unblock") {
      if (action === "block") {
        await client.query("INSERT INTO topshelf_platform.community_blocks VALUES($1,$2) ON CONFLICT DO NOTHING", [chat.id, user.id]);
      } else {
        await client.query("DELETE FROM topshelf_platform.community_blocks WHERE chat_id=$1 AND user_id=$2", [chat.id, user.id]);
      }
    } else if (action === "report") {
      await client.query("INSERT INTO topshelf_platform.community_reports(chat_id,reporter_id,reason) VALUES($1,$2,$3) " +
        "ON CONFLICT DO NOTHING", [chat.id, user.id, reason]);
    } else {
      if (chat.requested_by === user.id || chat.status !== "pending" || await hasBlock(client, chat.id)) {
        throw new ApiError(403, "request_not_available");
      }
      const request = await client.query("SELECT 1 FROM topshelf_platform.community_messages m WHERE m.chat_id=$1 AND " + retained, [chat.id]);
      if (!request.rowCount) throw new ApiError(404, "request_not_found");
      await client.query("UPDATE topshelf_platform.community_chats SET status=$2 WHERE id=$1",
        [chat.id, action === "accept" ? "accepted" : "declined"]);
    }
  });
}
