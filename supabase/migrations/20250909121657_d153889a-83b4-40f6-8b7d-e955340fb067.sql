-- Enable pg_cron extension if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Schedule event status check to run every hour
SELECT cron.schedule(
  'check-events-status',
  '0 * * * *', -- Every hour at minute 0
  $$
  SELECT
    net.http_post(
        url:='https://hxqzngwzjnfwvarjjtkx.supabase.co/functions/v1/check-events-status',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4cXpuZ3d6am5md3ZhcmpqdGt4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTczNjE0MTEsImV4cCI6MjA3MjkzNzQxMX0.na4X6kFWxVeb7Qjulp2hyi3CF6TfyZSJntxdmtLEOaw"}'::jsonb,
        body:='{"scheduled": true}'::jsonb
    ) as request_id;
  $$
);