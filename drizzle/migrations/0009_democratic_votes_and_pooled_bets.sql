CREATE TABLE public.story_votes (
 story_id text NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
 round_key text NOT NULL,
 user_id uuid NOT NULL,
 branch_id text NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(story_id, round_key, user_id)
);
GRANT SELECT ON public.story_votes TO authenticated;
GRANT ALL ON public.story_votes TO service_role;
ALTER TABLE public.story_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Readers see their own votes" ON public.story_votes FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE INDEX story_votes_branch_idx ON public.story_votes(story_id,round_key,branch_id);
ALTER TABLE public.stakes ADD COLUMN round_key text;
UPDATE public.stakes s SET round_key=COALESCE((SELECT b.id FROM public.branches b WHERE b.story_id=s.story_id AND b.is_canon ORDER BY b.ord DESC,b.id LIMIT 1),'__genesis__') WHERE s.status='pending';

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
 SELECT branch_id INTO v_old FROM public.story_votes WHERE story_id=p_story_id AND round_key=v_key AND user_id=auth.uid();
 IF v_old=p_branch_id THEN RETURN p_branch_id; END IF;
 IF v_old IS NOT NULL AND v_story.closes_at<=now() THEN RAISE EXCEPTION 'The clock has expired; your vote can no longer be changed'; END IF;
 INSERT INTO public.story_votes(story_id,round_key,user_id,branch_id) VALUES(p_story_id,v_key,auth.uid(),p_branch_id)
 ON CONFLICT(story_id,round_key,user_id) DO UPDATE SET branch_id=EXCLUDED.branch_id,updated_at=now();
 RETURN p_branch_id;
END $$;
REVOKE ALL ON FUNCTION public.cast_story_vote(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.cast_story_vote(text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.proposal_vote_tallies(p_story_id text)
RETURNS TABLE(branch_id text,total_stake numeric,staker_count bigint,voter_count bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 WITH current_round AS (SELECT COALESCE((SELECT id FROM public.branches WHERE story_id=p_story_id AND is_canon ORDER BY ord DESC,id LIMIT 1),'__genesis__') AS key)
 SELECT b.id,COALESCE(s.total,0),COALESCE(s.people,0),COALESCE(v.people,0)
 FROM public.branches b JOIN public.stories st ON st.id=b.story_id
 LEFT JOIN LATERAL(SELECT sum(amount) AS total,count(DISTINCT user_id) AS people FROM public.stakes WHERE story_id=p_story_id AND branch_id=b.id AND status='pending' AND round_key=(SELECT key FROM current_round)) s ON true
 LEFT JOIN LATERAL(SELECT count(*) AS people FROM public.story_votes WHERE story_id=p_story_id AND branch_id=b.id AND round_key=(SELECT key FROM current_round)) v ON true
 WHERE b.story_id=p_story_id AND b.is_proposal AND NOT b.is_canon AND (st.archived_at IS NULL OR st.author_id=auth.uid());
$$;
REVOKE ALL ON FUNCTION public.proposal_vote_tallies(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.proposal_vote_tallies(text) TO anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION public.validate_round_bet() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_story public.stories%ROWTYPE;
BEGIN
 SELECT * INTO v_story FROM public.stories WHERE id=NEW.story_id FOR UPDATE;
 IF NOT FOUND OR v_story.archived_at IS NOT NULL OR v_story.status='ended' THEN RAISE EXCEPTION 'Story is not open for bets'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.branches WHERE id=NEW.branch_id AND story_id=NEW.story_id AND is_proposal AND NOT is_canon) THEN RAISE EXCEPTION 'Branch is no longer open for bets'; END IF;
 IF NEW.amount<=0 OR NEW.amount<>trunc(NEW.amount) OR NEW.status<>'pending' OR NEW.payout IS NOT NULL OR NEW.settled_at IS NOT NULL THEN RAISE EXCEPTION 'Invalid bet'; END IF;
 SELECT COALESCE((SELECT id FROM public.branches WHERE story_id=NEW.story_id AND is_canon ORDER BY ord DESC,id LIMIT 1),'__genesis__') INTO NEW.round_key;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_round_bet BEFORE INSERT ON public.stakes FOR EACH ROW EXECUTE FUNCTION public.validate_round_bet();

CREATE OR REPLACE FUNCTION public.settle_story_vote_round(p_story_id text,p_early boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_story public.stories%ROWTYPE; v_key text; v_winner text; v_count bigint; v_ties bigint; v_pool numeric; v_winning numeric; v_ord integer;
BEGIN
 SELECT * INTO v_story FROM public.stories WHERE id=p_story_id FOR UPDATE;
 IF NOT FOUND OR v_story.archived_at IS NOT NULL OR v_story.status='ended' THEN RETURN jsonb_build_object('settled',false); END IF;
 IF NOT p_early AND (v_story.closes_at IS NULL OR v_story.closes_at>now()) THEN RETURN jsonb_build_object('settled',false); END IF;
 SELECT id INTO v_key FROM public.branches WHERE story_id=p_story_id AND is_canon ORDER BY ord DESC,id LIMIT 1;
 v_key:=COALESCE(v_key,'__genesis__');
 SELECT v.branch_id,count(*) INTO v_winner,v_count FROM public.story_votes v JOIN public.branches b ON b.id=v.branch_id WHERE v.story_id=p_story_id AND v.round_key=v_key AND b.is_proposal AND NOT b.is_canon GROUP BY v.branch_id ORDER BY count(*) DESC,v.branch_id LIMIT 1;
 IF v_count IS NULL OR v_count<3 THEN RETURN jsonb_build_object('settled',false,'waitingForVotes',true); END IF;
 SELECT count(*) INTO v_ties FROM (SELECT v.branch_id FROM public.story_votes v JOIN public.branches b ON b.id=v.branch_id WHERE v.story_id=p_story_id AND v.round_key=v_key AND b.is_proposal AND NOT b.is_canon GROUP BY v.branch_id HAVING count(*)=v_count) t;
 IF v_ties>1 THEN RETURN jsonb_build_object('settled',false,'waitingForVotes',true,'tied',true); END IF;
 -- Lock bets in the same order as their wallet effects, preventing concurrent refunds.
 PERFORM id FROM public.stakes WHERE story_id=p_story_id AND round_key=v_key AND status='pending' ORDER BY user_id,id FOR UPDATE;
 SELECT COALESCE(sum(amount),0),COALESCE(sum(amount) FILTER(WHERE branch_id=v_winner),0) INTO v_pool,v_winning FROM public.stakes WHERE story_id=p_story_id AND round_key=v_key AND status='pending';
 IF v_winning=0 THEN
  UPDATE public.stakes SET status='refunded',payout=amount,settled_at=now() WHERE story_id=p_story_id AND round_key=v_key AND status='pending';
 ELSE
  -- Largest remainder in hundredths preserves every star in the pool.
  WITH shares AS (
   SELECT id,amount,amount*(v_pool-v_winning)/v_winning*100 AS exact_bonus FROM public.stakes WHERE story_id=p_story_id AND round_key=v_key AND status='pending' AND branch_id=v_winner
  ), ranked AS (
   SELECT *,row_number() OVER(ORDER BY exact_bonus-floor(exact_bonus) DESC,id) AS rank,sum(floor(exact_bonus)) OVER() AS allocated FROM shares
  )
  UPDATE public.stakes s SET status='won',payout=r.amount+(floor(r.exact_bonus)+CASE WHEN r.rank<=round((v_pool-v_winning)*100)-r.allocated THEN 1 ELSE 0 END)/100,settled_at=now() FROM ranked r WHERE s.id=r.id;
  UPDATE public.stakes SET status='lost',payout=0,settled_at=now() WHERE story_id=p_story_id AND round_key=v_key AND status='pending';
 END IF;
 SELECT COALESCE(max(ord),0)+1 INTO v_ord FROM public.branches WHERE story_id=p_story_id AND is_canon;
 UPDATE public.branches SET is_canon=true,is_proposal=false,ord=v_ord WHERE id=v_winner AND story_id=p_story_id;
 UPDATE public.branches SET is_proposal=false WHERE story_id=p_story_id AND is_proposal;
 UPDATE public.stories SET closes_at=NULL WHERE id=p_story_id;
 RETURN jsonb_build_object('settled',true,'winnerBranchId',v_winner,'roundKey',v_key,'pool',v_pool);
END $$;
REVOKE ALL ON FUNCTION public.settle_story_vote_round(text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.settle_story_vote_round(text,boolean) TO service_role;