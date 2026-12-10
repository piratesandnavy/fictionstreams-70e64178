-- Run with psql -v producer_id=<isolated test user> -v viewer_id=<isolated test user>
-- Requires the isolated producer-check story, branch and season; all mutations roll back.
BEGIN;
SELECT set_config('test.producer_id', :'producer_id', true), set_config('test.viewer_id', :'viewer_id', true);
DO $$
DECLARE p uuid:=current_setting('test.producer_id')::uuid; u uuid:=current_setting('test.viewer_id')::uuid;
 v uuid:=gen_random_uuid(); pb numeric; ub numeric; treasury numeric;
BEGIN
 IF has_table_privilege('authenticated','public.character_cards','INSERT') THEN RAISE EXCEPTION 'Clients can create cards'; END IF;
 IF has_function_privilege('authenticated','public.unlock_visual(uuid,uuid,integer,integer)','EXECUTE') THEN RAISE EXCEPTION 'Clients can choose payouts'; END IF;
 SELECT available INTO pb FROM public.wallet_balances WHERE user_id=p;
 SELECT available INTO ub FROM public.wallet_balances WHERE user_id=u;
 INSERT INTO public.drop_visuals(id,story_id,branch_id,producer_id,kind,style,framing,mood,status,cost) VALUES(v,'producer-check-20261210','producer-check-drop-20261210',p,'video','graphic novel noir','close-up','moonlit','ready',250);
 -- Deliberately wrong legacy amounts must not affect server-chosen economics.
 PERFORM public.unlock_visual(u,v,1,999);
 IF (SELECT available FROM public.wallet_balances WHERE user_id=u)<>ub-20 THEN RAISE EXCEPTION 'Video charge must be 20'; END IF;
 IF (SELECT available FROM public.wallet_balances WHERE user_id=p)<>pb+12 THEN RAISE EXCEPTION 'Producer-author must receive 9+3'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.drop_visual_unlocks WHERE visual_id=v AND producer_share=9 AND author_share=3 AND cost=20 AND author_id=p) THEN RAISE EXCEPTION 'Incorrect receipt'; END IF;
 SELECT sum(amount) INTO treasury FROM public.platform_treasury_ledger WHERE source_id=v;
 IF treasury<>8 THEN RAISE EXCEPTION 'Video treasury must be 8'; END IF;
 PERFORM public.unlock_visual(u,v,20,9);
 IF (SELECT available FROM public.wallet_balances WHERE user_id=u)<>ub-20 THEN RAISE EXCEPTION 'Duplicate unlock charged twice'; END IF;
 IF (SELECT available FROM public.wallet_balances WHERE user_id=p)<>pb+12 THEN RAISE EXCEPTION 'Duplicate unlock paid twice'; END IF;
END $$;
ROLLBACK;
