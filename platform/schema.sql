BEGIN;

CREATE SCHEMA topshelf_platform;
REVOKE ALL ON SCHEMA topshelf_platform FROM PUBLIC;

CREATE TABLE topshelf_platform.users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    identity_issuer text NOT NULL,
    identity_subject text NOT NULL,
    username text NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9_]{1,32}$'),
    display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 100),
    avatar_url text,
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    UNIQUE (identity_issuer, identity_subject)
);

-- A retired username cannot be claimed by a different identity.
CREATE TABLE topshelf_platform.username_claims (
    username text PRIMARY KEY CHECK (username ~ '^[a-z0-9_]{1,32}$'),
    user_id uuid NOT NULL REFERENCES topshelf_platform.users(id)
);

CREATE TABLE topshelf_platform.apps (
    id text PRIMARY KEY CHECK (id ~ '^[a-z0-9][a-z0-9._-]{0,63}$'),
    oidc_client_id text NOT NULL UNIQUE,
    active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

CREATE TABLE topshelf_platform.communities (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
    slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{0,62}$'),
    owner_user_id uuid NOT NULL REFERENCES topshelf_platform.users(id),
    visibility text NOT NULL CHECK (visibility IN ('private', 'members-only', 'public')),
    created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

CREATE TABLE topshelf_platform.memberships (
    user_id uuid NOT NULL REFERENCES topshelf_platform.users(id),
    community_id uuid NOT NULL REFERENCES topshelf_platform.communities(id),
    role text NOT NULL CHECK (role IN ('owner', 'admin', 'member')),
    joined_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    PRIMARY KEY (community_id, user_id)
);
CREATE UNIQUE INDEX memberships_one_owner
    ON topshelf_platform.memberships (community_id) WHERE role = 'owner';
CREATE INDEX memberships_by_user ON topshelf_platform.memberships (user_id, community_id);

CREATE TABLE topshelf_platform.invitations (
    community_id uuid NOT NULL REFERENCES topshelf_platform.communities(id),
    user_id uuid NOT NULL REFERENCES topshelf_platform.users(id),
    invited_by uuid NOT NULL REFERENCES topshelf_platform.users(id),
    role text NOT NULL CHECK (role IN ('admin', 'member')),
    expires_at timestamptz NOT NULL,
    PRIMARY KEY (community_id, user_id)
);

CREATE TABLE topshelf_platform.app_grants (
    community_id uuid NOT NULL REFERENCES topshelf_platform.communities(id),
    app_id text NOT NULL REFERENCES topshelf_platform.apps(id),
    can_send boolean NOT NULL,
    can_receive boolean NOT NULL,
    -- NULL grants all types in this direction. An empty array grants none.
    send_types text[],
    receive_types text[],
    PRIMARY KEY (community_id, app_id)
);

CREATE TABLE topshelf_platform.transfers (
    id uuid PRIMARY KEY,
    community_id uuid NOT NULL REFERENCES topshelf_platform.communities(id),
    sender_user_id uuid NOT NULL REFERENCES topshelf_platform.users(id),
    recipient_user_id uuid REFERENCES topshelf_platform.users(id),
    source_app text NOT NULL REFERENCES topshelf_platform.apps(id),
    target_app text REFERENCES topshelf_platform.apps(id),
    payload_type text NOT NULL CHECK (payload_type ~ '^[a-z][a-z0-9_]{0,63}$'),
    encryption_key_id text NOT NULL,
    nonce bytea NOT NULL CHECK (octet_length(nonce) = 12),
    auth_tag bytea NOT NULL CHECK (octet_length(auth_tag) = 16),
    encrypted_payload bytea NOT NULL CHECK (octet_length(encrypted_payload) BETWEEN 1 AND 1048576),
    -- User-supplied metadata lives inside encrypted_payload, alongside the data.
    metadata jsonb NOT NULL DEFAULT '{"encoding":1}'::jsonb CHECK (jsonb_typeof(metadata) = 'object'),
    expires_at timestamptz,
    created_at timestamptz NOT NULL,
    idempotency_key text NOT NULL CHECK (char_length(idempotency_key) BETWEEN 1 AND 128),
    request_fingerprint bytea NOT NULL CHECK (octet_length(request_fingerprint) = 32),
    CHECK (expires_at IS NULL OR expires_at > created_at),
    UNIQUE (community_id, sender_user_id, source_app, idempotency_key)
);
CREATE INDEX transfers_inbox ON topshelf_platform.transfers (community_id, created_at, id);
CREATE INDEX transfers_direct_inbox ON topshelf_platform.transfers (community_id, recipient_user_id, created_at, id)
    WHERE recipient_user_id IS NOT NULL;
CREATE INDEX transfers_expiry ON topshelf_platform.transfers (expires_at) WHERE expires_at IS NOT NULL;

-- Acknowledgment is per user AND app. One reader cannot clear another reader's inbox.
CREATE TABLE topshelf_platform.transfer_reads (
    transfer_id uuid NOT NULL REFERENCES topshelf_platform.transfers(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES topshelf_platform.users(id),
    app_id text NOT NULL REFERENCES topshelf_platform.apps(id),
    read_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    PRIMARY KEY (transfer_id, user_id, app_id)
);

-- Keep audit records after payload cleanup. The API role can only insert here.
CREATE TABLE topshelf_platform.transfer_audit (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    transfer_id uuid NOT NULL,
    community_id uuid NOT NULL,
    actor_user_id uuid NOT NULL,
    actor_app text NOT NULL,
    event text NOT NULL CHECK (event IN ('sent', 'acknowledged')),
    payload_type text NOT NULL,
    target_app text,
    created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX transfer_audit_by_community ON topshelf_platform.transfer_audit (community_id, created_at);

CREATE TABLE topshelf_platform.send_rate_limits (
    user_id uuid NOT NULL REFERENCES topshelf_platform.users(id),
    app_id text NOT NULL REFERENCES topshelf_platform.apps(id),
    window_start timestamptz NOT NULL,
    request_count integer NOT NULL CHECK (request_count > 0),
    PRIMARY KEY (user_id, app_id)
);

CREATE TABLE topshelf_platform.webhooks (
    community_id uuid NOT NULL,
    app_id text NOT NULL,
    url text NOT NULL,
    enabled boolean NOT NULL DEFAULT true,
    PRIMARY KEY (community_id, app_id),
    FOREIGN KEY (community_id, app_id)
        REFERENCES topshelf_platform.app_grants(community_id, app_id) ON DELETE CASCADE
);

CREATE TABLE topshelf_platform.webhook_outbox (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id uuid NOT NULL,
    app_id text NOT NULL,
    transfer_id uuid NOT NULL REFERENCES topshelf_platform.transfers(id) ON DELETE CASCADE,
    attempts integer NOT NULL DEFAULT 0,
    available_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    lease_until timestamptz,
    delivered_at timestamptz,
    failed_at timestamptz,
    UNIQUE (transfer_id, app_id),
    FOREIGN KEY (community_id, app_id)
        REFERENCES topshelf_platform.webhooks(community_id, app_id) ON DELETE CASCADE
);
CREATE INDEX webhook_outbox_ready ON topshelf_platform.webhook_outbox (available_at, id)
    WHERE delivered_at IS NULL AND failed_at IS NULL;

REVOKE ALL ON ALL TABLES IN SCHEMA topshelf_platform FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA topshelf_platform FROM PUBLIC;

COMMIT;
