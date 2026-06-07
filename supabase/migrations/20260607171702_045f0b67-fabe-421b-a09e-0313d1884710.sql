
-- Public URL access for files in a public bucket bypasses storage.objects RLS,
-- so dropping the broad SELECT policy stops API listing without breaking <img> loads.
DROP POLICY IF EXISTS "story-covers public read" ON storage.objects;
