CREATE TABLE public.character_cards (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), story_id text NOT NULL REFERENCES public.stories(id), character_name text NOT NULL,
 anchor text NOT NULL, style text NOT NULL, producer_id uuid NOT NULL REFERENCES public.profiles(id), media_path text,
 status text NOT NULL DEFAULT 'generating' CHECK(status IN ('generating','ready','failed')), cost integer NOT NULL DEFAULT 50,
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(story_id,character_name)
);
GRANT SELECT ON public.character_cards TO authenticated;
GRANT ALL ON public.character_cards TO service_role;
ALTER TABLE public.character_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Pro users read visible character cards" ON public.character_cards FOR SELECT TO authenticated USING (
 EXISTS(SELECT 1 FROM public.stories s WHERE s.id=story_id AND s.archived_at IS NULL)
 AND EXISTS(SELECT 1 FROM public.pro_entitlements p WHERE p.user_id=(select auth.uid()) AND p.revoked_at IS NULL AND p.active_until>now())
);
CREATE INDEX character_cards_producer_idx ON public.character_cards(producer_id);
ALTER TABLE public.drop_visual_unlocks ADD COLUMN author_id uuid, ADD COLUMN author_share integer NOT NULL DEFAULT 0;
CREATE INDEX drop_visual_unlocks_author_idx ON public.drop_visual_unlocks(author_id,created_at DESC);
CREATE OR REPLACE FUNCTION public.finish_character_card(_card_id uuid,_user_id uuid,_media_path text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_card public.character_cards%ROWTYPE;
BEGIN
 SELECT * INTO v_card FROM public.character_cards WHERE id=_card_id AND producer_id=_user_id FOR UPDATE;
 IF NOT FOUND OR v_card.status<>'generating' THEN RAISE EXCEPTION 'Character card unavailable'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.pro_entitlements WHERE user_id=_user_id AND revoked_at IS NULL AND active_until>now()) THEN RAISE EXCEPTION 'Pro required'; END IF;
 UPDATE public.wallet_balances SET available=available-v_card.cost,updated_at=now() WHERE user_id=_user_id AND available>=v_card.cost;
 IF NOT FOUND THEN RAISE EXCEPTION 'not enough coins'; END IF;
 UPDATE public.character_cards SET status='ready',media_path=_media_path WHERE id=_card_id;
END $$;
REVOKE ALL ON FUNCTION public.finish_character_card(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.finish_character_card(uuid,uuid,text) TO service_role;
CREATE OR REPLACE FUNCTION public.unlock_visual(_user_id uuid,_visual_id uuid,_cost integer,_producer_share integer) RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_producer uuid; v_author uuid; v_kind text; v_balance numeric; v_price integer; v_share integer; v_author_share integer;
BEGIN
 SELECT v.producer_id,b.author_id,v.kind INTO v_producer,v_author,v_kind FROM public.drop_visuals v JOIN public.branches b ON b.id=v.branch_id JOIN public.stories s ON s.id=v.story_id WHERE v.id=_visual_id AND v.status='ready' AND s.archived_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'visual not found'; END IF;
 IF v_producer=_user_id THEN RAISE EXCEPTION 'already yours'; END IF;
 v_price:=CASE WHEN v_kind='video' THEN 20 ELSE 2 END; v_share:=CASE WHEN v_kind='video' THEN 9 ELSE 1 END; v_author_share:=CASE WHEN v_kind='video' THEN 3 ELSE 0 END;
 -- Legacy callers may send the old split; never trust caller-supplied prices or shares.
 INSERT INTO public.drop_visual_unlocks(user_id,visual_id,cost,producer_share,author_id,author_share) VALUES(_user_id,_visual_id,v_price,v_share,v_author,v_author_share) ON CONFLICT DO NOTHING;
 IF NOT FOUND THEN RETURN NULL; END IF;
 -- Wallet locks in stable account order prevent crossed viewer/producer deadlocks.
 PERFORM user_id FROM public.wallet_balances WHERE user_id IN (_user_id,v_producer,v_author) ORDER BY user_id FOR UPDATE;
 UPDATE public.wallet_balances SET available=available-v_price,updated_at=now() WHERE user_id=_user_id AND available>=v_price RETURNING available INTO v_balance;
 IF NOT FOUND THEN RAISE EXCEPTION 'not enough coins'; END IF;
 UPDATE public.wallet_balances SET available=available+v_share,updated_at=now() WHERE user_id=v_producer;
 IF v_author_share>0 THEN UPDATE public.wallet_balances SET available=available+v_author_share,updated_at=now() WHERE user_id=v_author; END IF;
 INSERT INTO public.platform_treasury_ledger(source,source_id,payer_id,amount) VALUES('visual_unlock',_visual_id,_user_id,v_price-v_share-v_author_share);
 RETURN v_balance;
END $$;
REVOKE ALL ON FUNCTION public.unlock_visual(uuid,uuid,integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.unlock_visual(uuid,uuid,integer,integer) TO service_role;