CREATE OR REPLACE FUNCTION public.cast_story_vote(p_story_id text,p_branch_id text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_story public.stories%ROWTYPE; v_key text; v_old text;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to vote'; END IF;
 SELECT * INTO v_story FROM public.stories WHERE id=p_story_id FOR UPDATE;
 IF NOT FOUND OR v_story.archived_at IS NOT NULL OR v_story.status='ended' THEN RAISE EXCEPTION 'Story is not open for voting'; END IF;
 SELECT id INTO v_key FROM public.branches WHERE story_id=p_story_id AND is_canon ORDER BY ord DESC,id LIMIT 1;
 v_key:=COALESCE(v_key,'__genesis__');
 IF NOT EXISTS(SELECT 1 FROM public.branches WHERE id=p_branch_id AND story_id=p_story_id AND is_proposal AND NOT is_canon) THEN RAISE EXCEPTION 'Branch is no longer open'; END IF;
 IF v_story.closes_at IS NULL OR v_story.closes_at<=now() THEN
  UPDATE public.stories SET closes_at=now()+make_interval(secs => (COALESCE(v_story.cadence_hours,24)*3600)::double precision) WHERE id=p_story_id;
 END IF;
 SELECT branch_id INTO v_old FROM public.story_votes WHERE story_id=p_story_id AND round_key=v_key AND user_id=auth.uid();
 IF v_old=p_branch_id THEN RETURN p_branch_id; END IF;
 INSERT INTO public.story_votes(story_id,round_key,user_id,branch_id) VALUES(p_story_id,v_key,auth.uid(),p_branch_id)
 ON CONFLICT(story_id,round_key,user_id) DO UPDATE SET branch_id=EXCLUDED.branch_id,updated_at=now();
 RETURN p_branch_id;
END $$;
REVOKE ALL ON FUNCTION public.cast_story_vote(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.cast_story_vote(text,text) TO authenticated;