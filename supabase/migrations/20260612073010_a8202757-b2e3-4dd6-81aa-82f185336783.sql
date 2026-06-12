
-- 1. Lock down sensitive branches columns from direct author UPDATE
REVOKE UPDATE (is_canon, is_proposal, vote_pct, ord, trending) ON public.branches FROM authenticated;

-- 2. Remove personal tables from realtime broadcast publication
ALTER PUBLICATION supabase_realtime DROP TABLE public.stakes;
ALTER PUBLICATION supabase_realtime DROP TABLE public.notifications;

-- 3. Add explicit storage.objects policies for story-covers bucket
-- Public read (bucket is intentionally public-read)
CREATE POLICY "story-covers public read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'story-covers');

-- Deny writes to authenticated/anon by omitting any INSERT/UPDATE/DELETE policy.
-- service_role bypasses RLS, so server-side uploadGeneratedCover continues to work.
