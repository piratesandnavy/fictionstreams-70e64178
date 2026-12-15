DROP POLICY IF EXISTS "profile-avatars public read" ON storage.objects;
CREATE POLICY "profile-avatars owner read" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'profile-avatars' AND (select auth.uid())::text = (storage.foldername(name))[1]);