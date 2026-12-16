CREATE OR REPLACE FUNCTION public.validate_profile_avatar()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  issuer TEXT;
  project_ref TEXT;
  storage_origin TEXT;
  expected_prefix TEXT;
BEGIN
  IF NEW.avatar_url IS NULL THEN
    RETURN NEW;
  END IF;

  issuer := auth.jwt() ->> 'iss';
  project_ref := auth.jwt() ->> 'ref';

  IF issuer IS NOT NULL AND issuer ~ '^https://[A-Za-z0-9.-]+/auth/v1$' THEN
    storage_origin := regexp_replace(issuer, '/auth/v1$', '');
  ELSIF project_ref IS NOT NULL AND project_ref ~ '^[a-z0-9]{20}$' THEN
    storage_origin := 'https://' || project_ref || '.supabase.co';
  END IF;

  IF storage_origin IS NULL THEN
    RAISE EXCEPTION 'invalid profile photo';
  END IF;

  expected_prefix := storage_origin || '/storage/v1/object/public/profile-avatars/' || NEW.id::text || '/';

  IF left(NEW.avatar_url, length(expected_prefix)) <> expected_prefix
    OR substring(NEW.avatar_url from length(expected_prefix) + 1) !~ '^avatar\.(webp|jpg)(\?v=[0-9]+)?$'
  THEN
    RAISE EXCEPTION 'invalid profile photo';
  END IF;

  RETURN NEW;
END;
$$;