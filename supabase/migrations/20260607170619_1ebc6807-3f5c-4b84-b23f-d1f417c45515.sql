
DROP POLICY IF EXISTS "story-covers public read" ON storage.objects;

-- Owners can list/select their own objects via the API; anyone can still load
-- files by public URL because the bucket is marked public (URL access bypasses
-- storage.objects RLS).
CREATE POLICY "story-covers owner select"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'story-covers'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
