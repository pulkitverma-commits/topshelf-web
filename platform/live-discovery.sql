-- Apply after live.sql with the schema owner. Email lookups only use a keyed digest.
BEGIN;

ALTER TABLE topshelf_platform.live_presence
    ADD COLUMN IF NOT EXISTS discovery_email_key text CHECK (discovery_email_key ~ '^[a-f0-9]{64}$'),
    ADD COLUMN IF NOT EXISTS last_email_lookup timestamptz;

CREATE INDEX IF NOT EXISTS live_discovery_email ON topshelf_platform.live_presence (app_id, discovery_email_key)
    WHERE discovery_email_key IS NOT NULL;

COMMIT;
