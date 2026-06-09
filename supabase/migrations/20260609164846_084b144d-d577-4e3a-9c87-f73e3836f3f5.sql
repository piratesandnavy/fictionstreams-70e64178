
REVOKE UPDATE (is_canon, is_proposal, vote_pct, ord, trending) ON public.branches FROM authenticated;

DROP POLICY IF EXISTS "story-covers owner insert" ON storage.objects;
DROP POLICY IF EXISTS "story-covers owner update" ON storage.objects;
DROP POLICY IF EXISTS "story-covers owner delete" ON storage.objects;
