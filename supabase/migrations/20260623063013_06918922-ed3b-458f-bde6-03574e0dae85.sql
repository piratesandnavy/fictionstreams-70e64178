-- 1) Remove close_votes from Realtime publication to prevent any authenticated
-- user from subscribing to channel topics broadcasting close_vote events.
-- Tally refresh still happens via branches realtime channel and query refetch.
ALTER PUBLICATION supabase_realtime DROP TABLE public.close_votes;

-- 2) Stop exposing story_invitations (which contains invitee_email PII and
-- secret tokens) to the Data API. All app access already runs through
-- server functions with the service_role client, which bypasses RLS, so
-- revoking client privileges is safe.
DROP POLICY IF EXISTS "invitations visible to story owner or invitee" ON public.story_invitations;
DROP POLICY IF EXISTS "owner or invitee updates invitation" ON public.story_invitations;
DROP POLICY IF EXISTS "story owner creates invitations" ON public.story_invitations;
DROP POLICY IF EXISTS "story owner deletes invitation" ON public.story_invitations;
REVOKE ALL ON public.story_invitations FROM anon, authenticated;
GRANT ALL ON public.story_invitations TO service_role;

-- 3) Prevent anonymous/authenticated clients from listing every file in the
-- public 'story-covers' bucket. Files remain reachable via their direct
-- public CDN URLs (storage.objects RLS does not apply to public-bucket
-- URL reads), so existing cover_url references keep working.
DROP POLICY IF EXISTS "story-covers public read" ON storage.objects;