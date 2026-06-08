-- Restrict author updates on branches to safe columns only; settler-managed columns
-- (is_canon, is_proposal, vote_pct, ord, trending) must only change via service_role / SECURITY DEFINER.
REVOKE UPDATE ON public.branches FROM authenticated;
GRANT UPDATE (text, beat, weight, parent_branch_id) ON public.branches TO authenticated;

-- Notifications must only be written by trusted server-side code (service_role).
-- Drop the self-insert policy and revoke INSERT from authenticated/anon.
DROP POLICY IF EXISTS "notif: own insert" ON public.notifications;
REVOKE INSERT ON public.notifications FROM authenticated;
REVOKE INSERT ON public.notifications FROM anon;
GRANT INSERT ON public.notifications TO service_role;