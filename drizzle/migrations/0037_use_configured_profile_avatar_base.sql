CREATE OR REPLACE FUNCTION public.validate_profile_avatar()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  storage_base CONSTANT TEXT := 'https://c--010cd354-ac49-4303-932c-709b50a78eb9-prod.lovable.cloud';
  expected_prefix TEXT;
BEGIN
  IF NEW.avatar_url IS NULL THEN
    RETURN NEW;
  END IF;

  expected_prefix := storage_base || '/storage/v1/object/public/profile-avatars/' || NEW.id::text || '/';

  IF left(NEW.avatar_url, length(expected_prefix)) <> expected_prefix
    OR substring(NEW.avatar_url from length(expected_prefix) + 1) !~ '^avatar\.(webp|jpg)(\?v=[0-9]+)?$'
  THEN
    RAISE EXCEPTION 'invalid profile photo';
  END IF;

  RETURN NEW;
END;
$$;
