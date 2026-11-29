ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS cadence_hours numeric NOT NULL DEFAULT 24;

CREATE OR REPLACE FUNCTION public.start_round_clock()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.is_proposal THEN
    UPDATE public.stories
      SET closes_at = now() + make_interval(secs => cadence_hours * 3600)
      WHERE id = NEW.story_id
        AND (closes_at IS NULL OR closes_at <= now())
        AND archived_at IS NULL AND status <> 'ended';
  END IF;
  RETURN NEW;
END $function$;

UPDATE public.stories SET cadence_hours = 0.25, closes_at = now() + interval '15 minutes' WHERE id = 'rostam-sohrab';