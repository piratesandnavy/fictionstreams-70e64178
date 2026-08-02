DROP POLICY IF EXISTS "branches: owner or collaborator insert" ON public.branches;

CREATE POLICY "branches: proposal insert by any authed user"
ON public.branches FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = author_id
  AND is_proposal = true
  AND is_canon = false
);

CREATE POLICY "branches: canon insert by owner or collaborator"
ON public.branches FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = author_id
  AND (
    EXISTS (SELECT 1 FROM public.stories s WHERE s.id = branches.story_id AND s.author_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.story_collaborators c WHERE c.story_id = branches.story_id AND c.user_id = auth.uid())
  )
);