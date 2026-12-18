import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";
import { ApiError, invalid, MAX_TRANSFER_BYTES } from "./http";

type TransferBinding = {
  id: string;
  community_id: string;
  sender_user_id: string;
  recipient_user_id: string | null;
  source_app: string;
  target_app: string | null;
  payload_type: string;
  expires_at: Date | null;
  created_at: Date;
};

export type LiveBinding = {
  id: string;
  app_id: string;
  sender_user_id: string;
  sender_session: string;
  recipient_user_id: string;
  recipient_session: string;
  payload_type: string;
  created_at: Date;
  expires_at: Date;
};

export type ChatBinding = {
  id: string;
  chat_id: string;
  sender_user_id: string;
  kind: string;
  created_at: Date;
  attachment?: true;
};

type Binding = TransferBinding | LiveBinding | ChatBinding;

type Envelope = { data: unknown; metadata: Record<string, unknown> };
export type SealedPayload = { encryption_key_id: string; nonce: Buffer; auth_tag: Buffer; encrypted_payload: Buffer };

let keyRing: { active: string; keys: Map<string, Buffer> } | undefined;

function keys() {
  if (keyRing) return keyRing;
  const active = process.env.TOPSHELF_TRANSFER_ACTIVE_KEY_ID;
  const raw = process.env.TOPSHELF_TRANSFER_KEYS_JSON;
  if (!active || !raw) throw new ApiError(503, "platform_unavailable");
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid transfer keyring");
  const loaded = new Map<string, Buffer>();
  for (const [id, value] of Object.entries(parsed)) {
    if (!/^[A-Za-z0-9._-]{1,64}$/.test(id) || typeof value !== "string" ||
        !/^[A-Za-z0-9+/]{43}=$/.test(value)) throw new Error("Invalid transfer key");
    const buffer = Buffer.from(value, "base64");
    if (buffer.length !== 32 || buffer.toString("base64") !== value) throw new Error("Invalid transfer key length");
    loaded.set(id, buffer);
  }
  if (!loaded.has(active)) throw new Error("Unknown active transfer key");
  keyRing = { active, keys: loaded };
  return keyRing;
}

function key(id: string) {
  const value = keys().keys.get(id);
  if (!value) throw new Error("Transfer key is unavailable");
  return value;
}

function associatedData(binding: Binding) {
  if ("chat_id" in binding) {
    return Buffer.from(JSON.stringify([
      "topshelf-community-chat-v1", binding.id, binding.chat_id, binding.sender_user_id,
      binding.kind, binding.created_at.toISOString(), binding.attachment === true,
    ]));
  }
  if ("sender_session" in binding) {
    return Buffer.from(JSON.stringify([
      "topshelf-platform-live-v1", binding.id, binding.app_id, binding.sender_user_id, binding.sender_session,
      binding.recipient_user_id, binding.recipient_session, binding.payload_type,
      binding.created_at.toISOString(), binding.expires_at.toISOString(),
    ]));
  }
  return Buffer.from(JSON.stringify([
    "topshelf-platform-transfer-v1", binding.id, binding.community_id, binding.sender_user_id,
    binding.recipient_user_id, binding.source_app, binding.target_app, binding.payload_type,
    binding.created_at.toISOString(), binding.expires_at?.toISOString() ?? null,
  ]));
}

export function canonicalJson(value: unknown, depth = 0): string {
  if (depth > 48) return invalid();
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return invalid();
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return "[" + value.map((item) => canonicalJson(item, depth + 1)).join(",") + "]";
  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    return "{" + Object.keys(object).sort().map((name) =>
      JSON.stringify(name) + ":" + canonicalJson(object[name], depth + 1)).join(",") + "}";
  }
  return invalid();
}

export function activeTransferKeyId() {
  return keys().active;
}

export function fingerprint(canonicalRequest: string, keyId = activeTransferKeyId()) {
  const derived = Buffer.from(hkdfSync("sha256", key(keyId), "", "topshelf-platform-idempotency-v1", 32));
  return createHmac("sha256", derived).update(canonicalRequest).digest();
}

export function sameFingerprint(stored: Buffer, canonicalRequest: string, keyId: string) {
  return timingSafeEqual(stored, fingerprint(canonicalRequest, keyId));
}

export function encrypt(binding: Binding, envelope: Envelope): SealedPayload {
  const plaintext = Buffer.from(canonicalJson(envelope));
  if (plaintext.length > MAX_TRANSFER_BYTES) throw new ApiError(413, "payload_too_large");
  return seal(binding, plaintext);
}

export function seal(binding: Binding, plaintext: Buffer, id = activeTransferKeyId()): SealedPayload {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(id), nonce, { authTagLength: 16 });
  cipher.setAAD(associatedData(binding));
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  return { encryption_key_id: id, nonce, auth_tag: cipher.getAuthTag(), encrypted_payload: encrypted };
}

export function unseal(binding: Binding, sealed: SealedPayload) {
  const decipher = createDecipheriv("aes-256-gcm", key(sealed.encryption_key_id), sealed.nonce, { authTagLength: 16 });
  decipher.setAAD(associatedData(binding));
  decipher.setAuthTag(sealed.auth_tag);
  return Buffer.concat([decipher.update(sealed.encrypted_payload), decipher.final()]);
}

export function decrypt(binding: Binding, sealed: SealedPayload): Envelope {
  return JSON.parse(unseal(binding, sealed).toString("utf8")) as Envelope;
}
