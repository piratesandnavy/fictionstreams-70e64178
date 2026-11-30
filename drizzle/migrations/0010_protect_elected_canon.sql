CREATE OR REPLACE FUNCTION public.protect_elected_canon() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF auth.role()='authenticated' THEN
  IF TG_OP='UPDATE' AND (NEW.is_canon IS DISTINCT FROM OLD.is_canon OR (OLD.is_canon AND NEW.ord IS DISTINCT FROM OLD.ord)) THEN RAISE EXCEPTION 'Canon can only be chosen by the reader vote'; END IF;
  IF TG_OP='INSERT' AND NEW.is_canon AND EXISTS(SELECT 1 FROM public.branches WHERE story_id=NEW.story_id AND is_canon) THEN RAISE EXCEPTION 'Later canon drops must be elected by readers'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protect_elected_canon BEFORE INSERT OR UPDATE ON public.branches FOR EACH ROW EXECUTE FUNCTION public.protect_elected_canon();