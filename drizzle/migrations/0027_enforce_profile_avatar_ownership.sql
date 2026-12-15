CREATE OR REPLACE FUNCTION public.validate_profile_avatar()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  request_host TEXT;
  expected_prefix TEXT;
BEGIN
  IF NEW.avatar_url IS NULL THEN
    RETURN NEW;
  END IF;

  request_host := NULLIF(current_setting('request.headers', true), '')::jsonb ->> 'host';
  expected_prefix := 'https://' || COALESCE(request_host, '') || '/storage/v1/object/public/profile-avatars/' || NEW.id::text || '/';

  IF request_host IS NULL
    OR left(NEW.avatar_url, length(expected_prefix)) <> expected_prefix
    OR substring(NEW.avatar_url from length(expected_prefix) + 1) !~ '^avatar\.(webp|jpg)(\?v=[0-9]+)?$'
  THEN
    RAISE EXCEPTION 'invalid profile photo';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_validate_avatar
BEFORE INSERT OR UPDATE OF avatar_url ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.validate_profile_avatar();