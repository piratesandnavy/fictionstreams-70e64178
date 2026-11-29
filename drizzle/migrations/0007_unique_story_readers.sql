ALTER TABLE public.stories ADD COLUMN readers_count integer NOT NULL DEFAULT 0;
CREATE TABLE public.story_reads (
  story_id text NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  reader_id uuid NOT NULL,
  branch_id text NOT NULL REFERENCES public.branches(id),
  first_read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (story_id, reader_id)
);
GRANT SELECT ON public.story_reads TO authenticated;
GRANT ALL ON public.story_reads TO service_role;
ALTER TABLE public.story_reads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "readers see own reading records" ON public.story_reads FOR SELECT TO authenticated USING (reader_id = (SELECT auth.uid()));
CREATE FUNCTION public.increment_story_readers() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.stories SET readers_count = readers_count + 1 WHERE id = NEW.story_id;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.increment_story_readers() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER increment_story_readers AFTER INSERT ON public.story_reads FOR EACH ROW EXECUTE FUNCTION public.increment_story_readers();
CREATE FUNCTION public.protect_story_reader_count() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.readers_count := 0;
  ELSIF NEW.readers_count IS DISTINCT FROM OLD.readers_count AND pg_trigger_depth() < 2 THEN
    RAISE EXCEPTION 'Reader counts are maintained automatically';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER protect_story_reader_count BEFORE INSERT OR UPDATE ON public.stories FOR EACH ROW EXECUTE FUNCTION public.protect_story_reader_count();
CREATE FUNCTION public.record_story_read(_story_id text, _branch_id text) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _reader uuid := auth.uid(); _count integer;
BEGIN
  IF _reader IS NULL THEN RAISE EXCEPTION 'Sign in to record reading'; END IF;
  PERFORM 1 FROM public.stories s JOIN public.branches b ON b.story_id = s.id
    WHERE s.id = _story_id AND b.id = _branch_id AND b.is_canon = true
    AND (s.archived_at IS NULL OR s.author_id = _reader);
  IF NOT FOUND THEN RAISE EXCEPTION 'Canon drop unavailable'; END IF;
  INSERT INTO public.story_reads(story_id, reader_id, branch_id) VALUES (_story_id, _reader, _branch_id)
    ON CONFLICT (story_id, reader_id) DO NOTHING;
  SELECT readers_count INTO _count FROM public.stories WHERE id = _story_id;
  RETURN _count;
END;
$$;
REVOKE ALL ON FUNCTION public.record_story_read(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_story_read(text, text) TO authenticated;
COMMENT ON COLUMN public.stories.readers_count IS 'Unique signed-in accounts that have viewed at least one canon drop; maintained by story_reads insert trigger.';