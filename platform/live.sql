-- Apply after schema.sql. Run as the schema owner.
BEGIN;

ALTER TABLE topshelf_platform.users ADD COLUMN live_avatar_jpeg bytea
    CHECK (octet_length(live_avatar_jpeg) <= 12000);

CREATE TABLE topshelf_platform.live_presence (
    user_id uuid NOT NULL REFERENCES topshelf_platform.users(id),
    app_id text NOT NULL REFERENCES topshelf_platform.apps(id),
    session_id uuid NOT NULL,
    expires_at timestamptz NOT NULL,
    PRIMARY KEY (user_id, app_id)
);

CREATE INDEX live_online ON topshelf_platform.live_presence (app_id, expires_at);

CREATE TABLE topshelf_platform.live_deliveries (
    id uuid PRIMARY KEY,
    app_id text NOT NULL REFERENCES topshelf_platform.apps(id),
    sender_user_id uuid NOT NULL REFERENCES topshelf_platform.users(id),
    sender_session uuid NOT NULL,
    recipient_user_id uuid NOT NULL REFERENCES topshelf_platform.users(id),
    recipient_session uuid NOT NULL,
    payload_type text NOT NULL CHECK (payload_type IN ('clipboard', 'message', 'file', 'chat', 'chat_request')),
    created_at timestamptz NOT NULL,
    expires_at timestamptz NOT NULL,
    encryption_key_id text NOT NULL,
    nonce bytea NOT NULL,
    auth_tag bytea NOT NULL,
    encrypted_payload bytea NOT NULL,
    request_fingerprint bytea NOT NULL,
    consumed_at timestamptz,
    CHECK (sender_user_id <> recipient_user_id)
);

CREATE INDEX live_delivery_inbox ON topshelf_platform.live_deliveries
    (app_id, recipient_user_id, recipient_session, created_at, id) WHERE consumed_at IS NULL;
CREATE INDEX live_delivery_expiry ON topshelf_platform.live_deliveries (expires_at);
COMMIT;
