CREATE OR REPLACE FUNCTION public.withdraw_story_vote(p_story_id text,p_branch_id text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_story public.stories%ROWTYPE; v_key text; v_vote text;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to vote'; END IF;
 SELECT * INTO v_story FROM public.stories WHERE id=p_story_id FOR UPDATE;
 IF NOT FOUND OR v_story.archived_at IS NOT NULL OR v_story.status='ended' THEN RAISE EXCEPTION 'Story is not open for voting'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.branches WHERE id=p_branch_id AND story_id=p_story_id AND is_proposal AND NOT is_canon) THEN RAISE EXCEPTION 'Branch is no longer open'; END IF;
 SELECT id INTO v_key FROM public.branches WHERE story_id=p_story_id AND is_canon ORDER BY ord DESC,id LIMIT 1;
 v_key:=COALESCE(v_key,'__genesis__');
 DELETE FROM public.story_votes WHERE story_id=p_story_id AND round_key=v_key AND user_id=auth.uid() AND branch_id=p_branch_id;
 SELECT branch_id INTO v_vote FROM public.story_votes WHERE story_id=p_story_id AND round_key=v_key AND user_id=auth.uid();
 RETURN v_vote;
END $$;
REVOKE ALL ON FUNCTION public.withdraw_story_vote(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.withdraw_story_vote(text,text) TO authenticated;