CREATE OR REPLACE FUNCTION public.redesign_character_card(
  _card_id uuid,
  _user_id uuid,
  _media_path text,
  _expected_media_path text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_card public.character_cards%ROWTYPE;
BEGIN
  IF _user_id IS NULL OR _media_path IS NULL OR _media_path NOT LIKE 'characters/%.png' THEN
    RAISE EXCEPTION 'Character card redesign unavailable';
  END IF;

  SELECT c.* INTO v_card
  FROM public.character_cards c
  JOIN public.stories s ON s.id = c.story_id
  WHERE c.id = _card_id
    AND c.status = 'ready'
    AND c.media_path = _expected_media_path
    AND s.archived_at IS NULL
  FOR UPDATE OF c;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'This card changed before the redesign finished. No stars were charged.';
  END IF;

  UPDATE public.wallet_balances
  SET available = available - v_card.cost, updated_at = now()
  WHERE user_id = _user_id AND available >= v_card.cost;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'A character card redesign costs 50 stars';
  END IF;

  UPDATE public.character_cards
  SET media_path = _media_path, producer_id = _user_id
  WHERE id = _card_id;

  RETURN v_card.media_path;
END;
$function$;

REVOKE ALL ON FUNCTION public.redesign_character_card(uuid, uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redesign_character_card(uuid, uuid, text, text) TO service_role;

COMMENT ON FUNCTION public.redesign_character_card(uuid, uuid, text, text) IS 'Atomically charges a saved 50-star character-card redesign and replaces its portrait and producer credit only when the expected portrait is still current.';