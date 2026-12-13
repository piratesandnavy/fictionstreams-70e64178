CREATE OR REPLACE FUNCTION public.enforce_pro_cover_style()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.cover_style IN ('color-manga', 'dark-fantasy', 'cyberpunk', 'graphic-novel', 'oil-painting', 'retro-sci-fi')
    AND (TG_OP = 'INSERT' OR NEW.cover_style IS DISTINCT FROM OLD.cover_style)
    AND auth.uid() IS NOT NULL
    AND NOT EXISTS (
      SELECT 1
      FROM public.pro_entitlements AS pe
      WHERE pe.user_id = auth.uid()
        AND pe.revoked_at IS NULL
        AND pe.active_until > now()
    )
  THEN
    RAISE EXCEPTION 'This art style is available with Pro.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER stories_enforce_pro_cover_style_insert
BEFORE INSERT ON public.stories
FOR EACH ROW EXECUTE FUNCTION public.enforce_pro_cover_style();

CREATE TRIGGER stories_enforce_pro_cover_style_update
BEFORE UPDATE OF cover_style ON public.stories
FOR EACH ROW EXECUTE FUNCTION public.enforce_pro_cover_style();