ALTER POLICY "follows: public read" ON public.follows TO authenticated USING (follower_id = (SELECT auth.uid()));
REVOKE SELECT ON public.follows FROM anon;
ALTER POLICY "author_follows: public read" ON public.author_follows TO authenticated USING (follower_id = (SELECT auth.uid()));
REVOKE SELECT ON public.author_follows FROM anon;
ALTER POLICY "stories: public read" ON public.stories USING (archived_at IS NULL OR author_id = (SELECT auth.uid()));
ALTER POLICY "profiles: public read" ON public.profiles USING (NULLIF(btrim(handle), '') IS NOT NULL OR id = (SELECT auth.uid()));
ALTER POLICY "branches: public read" ON public.branches USING (
  author_id = (SELECT auth.uid()) OR EXISTS (
    SELECT 1 FROM public.stories s WHERE s.id = branches.story_id
  )
);
ALTER POLICY "seasons: public read" ON public.seasons USING (
  EXISTS (SELECT 1 FROM public.stories s WHERE s.id = seasons.story_id)
);
ALTER POLICY "notes: public read" ON public.branch_notes USING (
  author_id = (SELECT auth.uid()) OR EXISTS (
    SELECT 1 FROM public.branches b JOIN public.stories s ON s.id = b.story_id
    WHERE b.id = branch_notes.branch_id
  )
);
ALTER POLICY "reactions: public read" ON public.branch_reactions USING (
  user_id = (SELECT auth.uid()) OR EXISTS (
    SELECT 1 FROM public.branches b JOIN public.stories s ON s.id = b.story_id
    WHERE b.id = branch_reactions.branch_id
  )
);
