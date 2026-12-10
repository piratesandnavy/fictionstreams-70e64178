CREATE OR REPLACE FUNCTION public.finish_character_card(_card_id uuid, _user_id uuid, _media_path text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_card public.character_cards%ROWTYPE;
BEGIN
 SELECT * INTO v_card FROM public.character_cards WHERE id=_card_id AND producer_id=_user_id FOR UPDATE;
 IF NOT FOUND OR v_card.status<>'generating' THEN RAISE EXCEPTION 'Character card unavailable'; END IF;
 UPDATE public.wallet_balances SET available=available-v_card.cost,updated_at=now() WHERE user_id=_user_id AND available>=v_card.cost;
 IF NOT FOUND THEN RAISE EXCEPTION 'not enough coins'; END IF;
 UPDATE public.character_cards SET status='ready',media_path=_media_path WHERE id=_card_id;
END $function$;
REVOKE ALL ON FUNCTION public.finish_character_card(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finish_character_card(uuid, uuid, text) TO service_role;