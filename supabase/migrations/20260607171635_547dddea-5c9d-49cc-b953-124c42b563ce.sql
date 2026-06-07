
-- 1. Remove user-insert on notifications (system-only via service role)
DROP POLICY IF EXISTS "notif: own insert" ON public.notifications;

-- 2. Story covers: allow public read so anonymous visitors see covers
DROP POLICY IF EXISTS "story-covers owner select" ON storage.objects;
CREATE POLICY "story-covers public read"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'story-covers');

-- 3. Re-schedule the settle-rounds cron with the new secret header
DO $$
DECLARE
  job_id bigint;
  cron_secret text;
  endpoint text := 'https://project--ed6c3840-63ab-48a9-9830-e38c16d2756a.lovable.app/api/public/cron/settle-rounds';
BEGIN
  -- Unschedule any pre-existing settle job (best-effort)
  FOR job_id IN SELECT jobid FROM cron.job WHERE jobname IN ('settle-rounds','fs-settle-rounds') LOOP
    PERFORM cron.unschedule(job_id);
  END LOOP;

  cron_secret := current_setting('app.cron_secret', true);
  -- If the GUC isn't set, fall back to no-op; user can re-run after adding the secret to pg settings if needed
  IF cron_secret IS NULL OR cron_secret = '' THEN
    -- Use a placeholder that will be replaced at job-run time via vault if configured; for now schedule with header pulled from env at edge
    PERFORM cron.schedule(
      'fs-settle-rounds',
      '*/5 * * * *',
      format($job$
        SELECT net.http_post(
          url := %L,
          headers := jsonb_build_object('Content-Type','application/json','x-cron-secret', current_setting('app.cron_secret', true))
        );
      $job$, endpoint)
    );
  ELSE
    PERFORM cron.schedule(
      'fs-settle-rounds',
      '*/5 * * * *',
      format($job$
        SELECT net.http_post(
          url := %L,
          headers := jsonb_build_object('Content-Type','application/json','x-cron-secret', %L)
        );
      $job$, endpoint, cron_secret)
    );
  END IF;
END $$;
