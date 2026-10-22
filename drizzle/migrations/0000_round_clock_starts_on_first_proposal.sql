CREATE OR REPLACE FUNCTION public.start_round_clock()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.is_proposal THEN
    UPDATE public.stories
      SET closes_at = now() + interval '24 hours'
      WHERE id = NEW.story_id AND closes_at IS NULL AND archived_at IS NULL AND status <> 'ended';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS branches_start_round_clock ON public.branches;
CREATE TRIGGER branches_start_round_clock AFTER INSERT ON public.branches
  FOR EACH ROW EXECUTE FUNCTION public.start_round_clock();

-- Idle stories: pause the clock until someone proposes.
UPDATE public.stories s SET closes_at = NULL
WHERE closes_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.branches b WHERE b.story_id = s.id AND b.is_proposal);