DROP POLICY IF EXISTS "follows: own write" ON public.follows;

CREATE OR REPLACE FUNCTION public.favorite_story(_story_id text)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $$
DECLARE v_user uuid := auth.uid(); v_balance numeric;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'sign in to favorite'; END IF;
  PERFORM 1 FROM public.stories WHERE id = _story_id AND archived_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'story unavailable'; END IF;
  INSERT INTO public.follows(follower_id, story_id) VALUES (v_user, _story_id) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN
    SELECT available INTO v_balance FROM public.wallet_balances WHERE user_id = v_user;
    RETURN v_balance;
  END IF;
  UPDATE public.wallet_balances SET available = available - 100, updated_at = now()
    WHERE user_id = v_user AND available >= 100 RETURNING available INTO v_balance;
  IF NOT FOUND THEN RAISE EXCEPTION 'favoriting costs 100 stars'; END IF;
  RETURN v_balance;
END $$;

REVOKE ALL ON FUNCTION public.favorite_story(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.favorite_story(text) TO authenticated;