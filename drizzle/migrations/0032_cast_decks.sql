CREATE TABLE public.cast_decks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id text NOT NULL REFERENCES public.stories(id),
  owner_id uuid NOT NULL REFERENCES public.profiles(id),
  style text NOT NULL,
  title text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (story_id, owner_id)
);
CREATE INDEX cast_decks_owner_idx ON public.cast_decks (owner_id);
GRANT ALL ON public.cast_decks TO service_role;
ALTER TABLE public.cast_decks ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.character_cards ADD COLUMN deck_id uuid REFERENCES public.cast_decks(id);
ALTER TABLE public.drop_visuals ADD COLUMN deck_id uuid REFERENCES public.cast_decks(id);
ALTER TABLE public.drop_visual_unlocks ADD COLUMN cast_owner_id uuid, ADD COLUMN cast_share integer NOT NULL DEFAULT 0;

-- Existing shared cards become one deck per story, owned by the earliest active card's producer.
INSERT INTO public.cast_decks (story_id, owner_id, style, created_at)
SELECT DISTINCT ON (c.story_id) c.story_id, c.producer_id, c.style, c.created_at
FROM public.character_cards c
ORDER BY c.story_id, (c.status = 'failed'), c.created_at;
UPDATE public.character_cards c SET deck_id = d.id FROM public.cast_decks d WHERE d.story_id = c.story_id AND c.deck_id IS NULL;
UPDATE public.drop_visuals v SET deck_id = d.id FROM public.cast_decks d WHERE d.story_id = v.story_id AND v.deck_id IS NULL AND d.created_at <= v.created_at;

ALTER TABLE public.character_cards DROP CONSTRAINT character_cards_story_id_character_name_key;
CREATE UNIQUE INDEX character_cards_deck_name_key ON public.character_cards (deck_id, character_name);
-- Cards written without a deck (the previously published app) keep the old one-per-story rule.
CREATE UNIQUE INDEX character_cards_legacy_story_name_key ON public.character_cards (story_id, character_name) WHERE deck_id IS NULL;
CREATE INDEX drop_visuals_deck_idx ON public.drop_visuals (deck_id);
CREATE INDEX drop_visual_unlocks_cast_owner_idx ON public.drop_visual_unlocks (cast_owner_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.unlock_visual(_user_id uuid, _visual_id uuid, _cost integer, _producer_share integer)
 RETURNS numeric
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE v_producer uuid; v_author uuid; v_cast uuid; v_kind text; v_balance numeric; v_price integer; v_share integer; v_author_share integer; v_cast_share integer;
BEGIN
 SELECT v.producer_id,b.author_id,v.kind,d.owner_id INTO v_producer,v_author,v_kind,v_cast FROM public.drop_visuals v JOIN public.branches b ON b.id=v.branch_id JOIN public.stories s ON s.id=v.story_id LEFT JOIN public.cast_decks d ON d.id=v.deck_id WHERE v.id=_visual_id AND v.status='ready' AND s.archived_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'visual not found'; END IF;
 IF v_producer=_user_id THEN RAISE EXCEPTION 'already yours'; END IF;
 v_price:=CASE WHEN v_kind='video' THEN 20 ELSE 2 END; v_share:=CASE WHEN v_kind='video' THEN 9 ELSE 1 END; v_author_share:=CASE WHEN v_kind='video' THEN 3 ELSE 0 END;
 -- A video made with another producer's cast deck pays that deck's owner 2 from the producer's share.
 v_cast_share:=CASE WHEN v_kind='video' AND v_cast IS NOT NULL AND v_cast<>v_producer THEN 2 ELSE 0 END;
 IF v_cast_share=0 THEN v_cast:=NULL; END IF;
 v_share:=v_share-v_cast_share;
 -- Legacy callers may send the old split; never trust caller-supplied prices or shares.
 INSERT INTO public.drop_visual_unlocks(user_id,visual_id,cost,producer_share,author_id,author_share,cast_owner_id,cast_share) VALUES(_user_id,_visual_id,v_price,v_share,v_author,v_author_share,v_cast,v_cast_share) ON CONFLICT DO NOTHING;
 IF NOT FOUND THEN RETURN NULL; END IF;
 -- Wallet locks in stable account order prevent crossed deadlocks.
 PERFORM user_id FROM public.wallet_balances WHERE user_id IN (_user_id,v_producer,v_author,v_cast) ORDER BY user_id FOR UPDATE;
 UPDATE public.wallet_balances SET available=available-v_price,updated_at=now() WHERE user_id=_user_id AND available>=v_price RETURNING available INTO v_balance;
 IF NOT FOUND THEN RAISE EXCEPTION 'not enough coins'; END IF;
 UPDATE public.wallet_balances SET available=available+v_share,updated_at=now() WHERE user_id=v_producer;
 IF v_author_share>0 THEN UPDATE public.wallet_balances SET available=available+v_author_share,updated_at=now() WHERE user_id=v_author; END IF;
 IF v_cast_share>0 THEN UPDATE public.wallet_balances SET available=available+v_cast_share,updated_at=now() WHERE user_id=v_cast; END IF;
 INSERT INTO public.platform_treasury_ledger(source,source_id,payer_id,amount) VALUES('visual_unlock',_visual_id,_user_id,v_price-v_share-v_author_share-v_cast_share);
 RETURN v_balance;
END $function$;