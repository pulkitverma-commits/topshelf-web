-- Apply after live.sql and the existing Platform API grants.
BEGIN;
GRANT UPDATE (live_avatar_jpeg) ON topshelf_platform.users TO topshelf_platform_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON topshelf_platform.live_presence TO topshelf_platform_api;
GRANT SELECT, INSERT ON topshelf_platform.live_deliveries TO topshelf_platform_api;
GRANT UPDATE (consumed_at, encrypted_payload) ON topshelf_platform.live_deliveries TO topshelf_platform_api;
COMMIT;
