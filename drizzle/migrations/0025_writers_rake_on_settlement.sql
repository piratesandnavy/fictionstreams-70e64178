CREATE OR REPLACE FUNCTION public.settle_story_vote_round(p_story_id text,p_early boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_story public.stories%ROWTYPE; v_key text; v_winner text; v_count bigint; v_ties bigint; v_pool numeric; v_winning numeric; v_ord integer; v_rake numeric:=0; v_bonus numeric; v_author uuid;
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
 PERFORM id FROM public.stakes WHERE story_id=p_story_id AND round_key=v_key AND status='pending' ORDER BY user_id,id FOR UPDATE;
 SELECT COALESCE(sum(amount),0),COALESCE(sum(amount) FILTER(WHERE branch_id=v_winner),0) INTO v_pool,v_winning FROM public.stakes WHERE story_id=p_story_id AND round_key=v_key AND status='pending';
 IF v_winning=0 THEN
  UPDATE public.stakes SET status='refunded',payout=amount,settled_at=now() WHERE story_id=p_story_id AND round_key=v_key AND status='pending';
 ELSE
  -- Writer's rake: 20% of the losing pool, whole stars, to the winning author.
  v_rake:=floor((v_pool-v_winning)*0.2);
  v_bonus:=v_pool-v_winning-v_rake;
  WITH shares AS (
   SELECT id,amount,amount*v_bonus/v_winning*100 AS exact_bonus FROM public.stakes WHERE story_id=p_story_id AND round_key=v_key AND status='pending' AND branch_id=v_winner
  ), ranked AS (
   SELECT *,row_number() OVER(ORDER BY exact_bonus-floor(exact_bonus) DESC,id) AS rank,sum(floor(exact_bonus)) OVER() AS allocated FROM shares
  )
  UPDATE public.stakes s SET status='won',payout=r.amount+(floor(r.exact_bonus)+CASE WHEN r.rank<=round(v_bonus*100)-r.allocated THEN 1 ELSE 0 END)/100,settled_at=now() FROM ranked r WHERE s.id=r.id;
  UPDATE public.stakes SET status='lost',payout=0,settled_at=now() WHERE story_id=p_story_id AND round_key=v_key AND status='pending';
  IF v_rake>0 THEN
   SELECT author_id INTO v_author FROM public.branches WHERE id=v_winner;
   INSERT INTO public.wallet_balances(user_id) VALUES(v_author) ON CONFLICT(user_id) DO NOTHING;
   UPDATE public.wallet_balances SET available=available+v_rake,updated_at=now() WHERE user_id=v_author;
  END IF;
 END IF;
 SELECT COALESCE(max(ord),0)+1 INTO v_ord FROM public.branches WHERE story_id=p_story_id AND is_canon;
 UPDATE public.branches SET is_canon=true,is_proposal=false,ord=v_ord WHERE id=v_winner AND story_id=p_story_id;
 UPDATE public.branches SET is_proposal=false WHERE story_id=p_story_id AND is_proposal;
 UPDATE public.stories SET closes_at=NULL WHERE id=p_story_id;
 RETURN jsonb_build_object('settled',true,'winnerBranchId',v_winner,'roundKey',v_key,'pool',v_pool,'writerRake',v_rake);
END $$;
REVOKE ALL ON FUNCTION public.settle_story_vote_round(text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.settle_story_vote_round(text,boolean) TO service_role;