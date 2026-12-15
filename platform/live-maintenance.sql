-- Apply as the schema owner after live.sql. The API role cannot run the cleanup.
BEGIN;

CREATE INDEX IF NOT EXISTS live_presence_expiry ON topshelf_platform.live_presence (expires_at);

CREATE OR REPLACE FUNCTION topshelf_platform.purge_expired_live_rows()
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO pg_catalog, pg_temp
AS $$
DECLARE
    cutoff timestamptz := clock_timestamp();
BEGIN
    DELETE FROM topshelf_platform.live_deliveries WHERE expires_at <= cutoff;
    DELETE FROM topshelf_platform.live_presence WHERE expires_at <= cutoff;
END;
$$;

REVOKE ALL ON FUNCTION topshelf_platform.purge_expired_live_rows() FROM PUBLIC;

COMMIT;
