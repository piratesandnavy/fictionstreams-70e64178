CREATE TABLE public.lounge_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 story_id text NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
 branch_id text REFERENCES public.branches(id) ON DELETE CASCADE,
 author_id uuid NOT NULL REFERENCES public.profiles(id),
 text text NOT NULL CHECK (char_length(btrim(text)) BETWEEN 1 AND 1000),
 emotion text CHECK (emotion IN ('gasp','chills','fire','twist','dark')),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.lounge_messages TO anon;
GRANT SELECT, INSERT, DELETE ON public.lounge_messages TO authenticated;
GRANT ALL ON public.lounge_messages TO service_role;
ALTER TABLE public.lounge_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "lounge messages read" ON public.lounge_messages FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id));
CREATE POLICY "lounge messages post" ON public.lounge_messages FOR INSERT TO authenticated WITH CHECK (author_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id) AND (branch_id IS NULL OR EXISTS (SELECT 1 FROM public.branches b WHERE b.id = branch_id AND b.story_id = lounge_messages.story_id AND b.is_canon)));
CREATE POLICY "lounge messages remove" ON public.lounge_messages FOR DELETE TO authenticated USING (author_id = (select auth.uid()));
CREATE INDEX lounge_messages_story_time_idx ON public.lounge_messages(story_id,created_at DESC,id);
CREATE INDEX lounge_messages_branch_idx ON public.lounge_messages(branch_id);
CREATE INDEX lounge_messages_author_idx ON public.lounge_messages(author_id);
CREATE TABLE public.lounge_drop_reactions (
 story_id text NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
 branch_id text NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES public.profiles(id),
 kind text NOT NULL CHECK (kind IN ('gasp','chills','fire','twist','dark')),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(branch_id,user_id,kind)
);
GRANT SELECT ON public.lounge_drop_reactions TO anon;
GRANT SELECT, INSERT, DELETE ON public.lounge_drop_reactions TO authenticated;
GRANT ALL ON public.lounge_drop_reactions TO service_role;
ALTER TABLE public.lounge_drop_reactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "lounge reactions read" ON public.lounge_drop_reactions FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id));
CREATE POLICY "lounge reactions add" ON public.lounge_drop_reactions FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.branches b JOIN public.stories s ON s.id=b.story_id WHERE b.id=branch_id AND b.story_id=lounge_drop_reactions.story_id AND b.is_canon));
CREATE POLICY "lounge reactions remove" ON public.lounge_drop_reactions FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX lounge_reactions_story_idx ON public.lounge_drop_reactions(story_id);
CREATE INDEX lounge_reactions_user_idx ON public.lounge_drop_reactions(user_id);
CREATE FUNCTION public.lounge_reaction_counts(p_story_id text) RETURNS TABLE(branch_id text,kind text,total bigint,mine boolean) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
 SELECT r.branch_id,r.kind,count(*),bool_or(r.user_id = (select auth.uid())) FROM public.lounge_drop_reactions r WHERE r.story_id=p_story_id GROUP BY r.branch_id,r.kind;
$$;
GRANT EXECUTE ON FUNCTION public.lounge_reaction_counts(text) TO anon,authenticated,service_role;
CREATE FUNCTION public.ring_story_lounge() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 PERFORM realtime.send('{}'::jsonb,'changed','lounge:' || CASE WHEN TG_OP='DELETE' THEN OLD.story_id ELSE NEW.story_id END,true);
 RETURN NULL;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ring_story_lounge() FROM public,anon,authenticated;
CREATE TRIGGER lounge_messages_ring AFTER INSERT OR DELETE ON public.lounge_messages FOR EACH ROW EXECUTE FUNCTION public.ring_story_lounge();
CREATE TRIGGER lounge_reactions_ring AFTER INSERT OR DELETE ON public.lounge_drop_reactions FOR EACH ROW EXECUTE FUNCTION public.ring_story_lounge();
CREATE POLICY "read story lounge signals" ON realtime.messages FOR SELECT TO authenticated USING (extension='broadcast' AND EXISTS (SELECT 1 FROM public.stories s WHERE 'lounge:' || s.id = (select realtime.topic())));