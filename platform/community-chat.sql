-- Apply after live-maintenance.sql and live-grants.sql as the schema owner.
BEGIN;

CREATE TABLE topshelf_platform.community_directory (
    app_id text NOT NULL REFERENCES topshelf_platform.apps(id),
    user_id uuid NOT NULL REFERENCES topshelf_platform.users(id),
    email_key text CHECK (email_key ~ '^[0-9a-f]{64}$'),
    last_email_lookup timestamptz,
    PRIMARY KEY (app_id, user_id)
);
CREATE INDEX community_directory_email ON topshelf_platform.community_directory (app_id, email_key)
    WHERE email_key IS NOT NULL;

INSERT INTO topshelf_platform.community_directory (app_id, user_id, email_key)
SELECT app_id, user_id, discovery_email_key FROM topshelf_platform.live_presence
WHERE expires_at > clock_timestamp()
UNION
SELECT a.id, u.id, NULL FROM topshelf_platform.apps a CROSS JOIN topshelf_platform.users u
WHERE a.id = 'topshelf-mac' AND u.identity_issuer = 'https://accounts.google.com'
ON CONFLICT (app_id, user_id) DO NOTHING;
-- Preserve email opt-ins for existing sessions where both backfill queries matched.
UPDATE topshelf_platform.community_directory d SET email_key = p.discovery_email_key
FROM topshelf_platform.live_presence p
WHERE (d.app_id, d.user_id) = (p.app_id, p.user_id) AND p.expires_at > clock_timestamp();

CREATE TABLE topshelf_platform.community_chats (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    app_id text NOT NULL,
    first_user uuid NOT NULL,
    second_user uuid NOT NULL,
    requested_by uuid NOT NULL CHECK (requested_by IN (first_user, second_user)),
    status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'pending', 'accepted', 'declined')),
    first_read bigint NOT NULL DEFAULT 0,
    second_read bigint NOT NULL DEFAULT 0,
    last_activity timestamptz NOT NULL DEFAULT clock_timestamp(),
    CHECK (first_user < second_user),
    UNIQUE (app_id, first_user, second_user),
    FOREIGN KEY (app_id, first_user) REFERENCES topshelf_platform.community_directory(app_id, user_id),
    FOREIGN KEY (app_id, second_user) REFERENCES topshelf_platform.community_directory(app_id, user_id)
);
CREATE INDEX community_chats_first ON topshelf_platform.community_chats (app_id, first_user, last_activity DESC);
CREATE INDEX community_chats_second ON topshelf_platform.community_chats (app_id, second_user, last_activity DESC);

CREATE TABLE topshelf_platform.community_messages (
    id uuid PRIMARY KEY,
    sequence bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
    chat_id uuid NOT NULL REFERENCES topshelf_platform.community_chats(id),
    sender_user_id uuid NOT NULL REFERENCES topshelf_platform.users(id),
    kind text NOT NULL CHECK (kind IN ('message', 'file', 'clipboard')),
    created_at timestamptz NOT NULL,
    encryption_key_id text NOT NULL,
    nonce bytea NOT NULL CHECK (octet_length(nonce) = 12),
    auth_tag bytea NOT NULL CHECK (octet_length(auth_tag) = 16),
    encrypted_payload bytea NOT NULL CHECK (octet_length(encrypted_payload) <= 32768),
    attachment_nonce bytea,
    attachment_tag bytea,
    encrypted_attachment bytea,
    request_fingerprint bytea NOT NULL CHECK (octet_length(request_fingerprint) = 32),
    CHECK (
      (attachment_nonce IS NULL AND attachment_tag IS NULL AND encrypted_attachment IS NULL)
      OR (octet_length(attachment_nonce) = 12 AND octet_length(attachment_tag) = 16
          AND encrypted_attachment IS NOT NULL AND octet_length(encrypted_attachment) <= 3145728
          AND attachment_nonce IS NOT NULL AND attachment_tag IS NOT NULL)
    )
);
CREATE INDEX community_messages_history ON topshelf_platform.community_messages (chat_id, sequence DESC);
CREATE INDEX community_messages_retention ON topshelf_platform.community_messages (created_at);

CREATE TABLE topshelf_platform.community_blocks (
    chat_id uuid NOT NULL REFERENCES topshelf_platform.community_chats(id),
    user_id uuid NOT NULL REFERENCES topshelf_platform.users(id),
    PRIMARY KEY (chat_id, user_id)
);

CREATE TABLE topshelf_platform.community_reports (
    chat_id uuid NOT NULL REFERENCES topshelf_platform.community_chats(id),
    reporter_id uuid NOT NULL REFERENCES topshelf_platform.users(id),
    reason text NOT NULL CHECK (reason IN ('spam', 'abuse', 'unsafe_file')),
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    PRIMARY KEY (chat_id, reporter_id)
);

GRANT SELECT, INSERT, UPDATE ON topshelf_platform.community_directory TO topshelf_platform_api;
GRANT SELECT, INSERT ON topshelf_platform.community_chats, topshelf_platform.community_messages TO topshelf_platform_api;
GRANT UPDATE (status, requested_by, first_read, second_read, last_activity) ON topshelf_platform.community_chats TO topshelf_platform_api;
GRANT USAGE ON SEQUENCE topshelf_platform.community_messages_sequence_seq TO topshelf_platform_api;
GRANT SELECT, INSERT, DELETE ON topshelf_platform.community_blocks TO topshelf_platform_api;
GRANT INSERT ON topshelf_platform.community_reports TO topshelf_platform_api;

CREATE OR REPLACE FUNCTION topshelf_platform.purge_expired_live_rows()
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path TO pg_catalog, pg_temp AS $$
DECLARE
    cutoff timestamptz := clock_timestamp();
BEGIN
    DELETE FROM topshelf_platform.live_deliveries WHERE expires_at <= cutoff;
    DELETE FROM topshelf_platform.live_presence WHERE expires_at <= cutoff;
    DELETE FROM topshelf_platform.community_messages WHERE created_at <= cutoff - interval '30 days';
    UPDATE topshelf_platform.community_chats c SET status='new'
    WHERE c.status='pending' AND c.last_activity <= cutoff - interval '30 days'
      AND NOT EXISTS (SELECT 1 FROM topshelf_platform.community_messages m WHERE m.chat_id=c.id);
END;
$$;
REVOKE ALL ON FUNCTION topshelf_platform.purge_expired_live_rows() FROM PUBLIC;

COMMIT;
