-- Apply as the schema owner on the dedicated Supabase project after live-maintenance.sql.
CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule(
    'topshelf_purge_expired_live_rows',
    '* * * * *',
    'SELECT topshelf_platform.purge_expired_live_rows()'
);
