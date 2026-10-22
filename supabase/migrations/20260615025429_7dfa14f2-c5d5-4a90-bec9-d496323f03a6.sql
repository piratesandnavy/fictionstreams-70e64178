
DROP POLICY IF EXISTS "branches: author insert" ON public.branches;
CREATE POLICY "branches: owner or collaborator insert"
ON public.branches FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = author_id
  AND (
    EXISTS (SELECT 1 FROM public.stories s WHERE s.id = branches.story_id AND s.author_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.story_collaborators c WHERE c.story_id = branches.story_id AND c.user_id = auth.uid())
  )
);

DROP POLICY IF EXISTS "story-covers public read" ON storage.objects;
DROP POLICY IF EXISTS "story-covers owner insert" ON storage.objects;
DROP POLICY IF EXISTS "story-covers owner update" ON storage.objects;
DROP POLICY IF EXISTS "story-covers owner delete" ON storage.objects;
CREATE POLICY "story-covers public read" ON storage.objects FOR SELECT USING (bucket_id = 'story-covers');
CREATE POLICY "story-covers owner insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'story-covers' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "story-covers owner update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'story-covers' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'story-covers' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "story-covers owner delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'story-covers' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "user_roles: admin insert" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles: admin update" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles: admin delete" ON public.user_roles;
