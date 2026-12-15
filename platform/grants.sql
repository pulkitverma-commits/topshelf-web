-- Run as the schema owner after provisioning a server-only role named
-- topshelf_platform_api. Grant it to the Platform service login only.
BEGIN;
GRANT USAGE ON SCHEMA topshelf_platform TO topshelf_platform_api;
GRANT SELECT ON ALL TABLES IN SCHEMA topshelf_platform TO topshelf_platform_api;
REVOKE SELECT ON topshelf_platform.transfer_audit FROM topshelf_platform_api;

GRANT INSERT, UPDATE ON topshelf_platform.users TO topshelf_platform_api;
GRANT INSERT ON topshelf_platform.username_claims TO topshelf_platform_api;
GRANT INSERT ON topshelf_platform.communities TO topshelf_platform_api;
GRANT INSERT, DELETE ON topshelf_platform.memberships TO topshelf_platform_api;
GRANT INSERT, UPDATE, DELETE ON topshelf_platform.invitations, topshelf_platform.app_grants,
    topshelf_platform.webhooks TO topshelf_platform_api;
GRANT INSERT ON topshelf_platform.transfers, topshelf_platform.transfer_reads,
    topshelf_platform.transfer_audit TO topshelf_platform_api;
GRANT USAGE ON SEQUENCE topshelf_platform.transfer_audit_id_seq TO topshelf_platform_api;
GRANT INSERT, UPDATE ON topshelf_platform.send_rate_limits, topshelf_platform.webhook_outbox TO topshelf_platform_api;

-- PostgreSQL requires UPDATE on a column to take a SELECT FOR SHARE/UPDATE row lock.
-- The API does not change these columns through its routes.
GRANT UPDATE (created_at) ON topshelf_platform.apps, topshelf_platform.communities TO topshelf_platform_api;
GRANT UPDATE (joined_at) ON topshelf_platform.memberships TO topshelf_platform_api;
COMMIT;
