CREATE OR REPLACE FUNCTION public.validate_profile_avatar()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  storage_origin CONSTANT TEXT := 'https://voaleiywatuebqszvpwc.supabase.co';
  expected_prefix TEXT;
  local_pattern TEXT;
  file_and_version TEXT;
BEGIN
  IF NEW.avatar_url IS NULL THEN
    RETURN NEW;
  END IF;

  expected_prefix := storage_origin || '/storage/v1/object/public/profile-avatars/' || NEW.id::text || '/';
  local_pattern := '^http://[a-z0-9-]+(:[0-9]+)?(/[A-Za-z0-9._~-]+)*/storage/v1/object/public/profile-avatars/'
    || NEW.id::text || '/avatar\.(webp|jpg)(\?v=[0-9]+)?$';

  IF left(NEW.avatar_url, length(expected_prefix)) = expected_prefix THEN
    file_and_version := substring(NEW.avatar_url from length(expected_prefix) + 1);
    IF file_and_version !~ '^avatar\.(webp|jpg)(\?v=[0-9]+)?$' THEN
      RAISE EXCEPTION 'invalid profile photo';
    END IF;
  ELSIF NEW.avatar_url ~ local_pattern THEN
    file_and_version := substring(NEW.avatar_url from 'avatar\.(webp|jpg)(\?v=[0-9]+)?$');
  ELSE
    RAISE EXCEPTION 'invalid profile photo';
  END IF;

  NEW.avatar_url := expected_prefix || file_and_version;
  RETURN NEW;
END;
$$;