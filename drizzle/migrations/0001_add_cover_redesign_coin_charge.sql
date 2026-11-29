CREATE OR REPLACE FUNCTION public.spend_cover_redesign()
RETURNS NUMERIC(12,2)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID;
  v_balance NUMERIC(12,2);
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'sign in to redesign a cover';
  END IF;

  UPDATE public.wallet_balances
  SET available = available - 50,
      updated_at = now()
  WHERE user_id = v_user_id
    AND available >= 50
  RETURNING available INTO v_balance;

  IF NOT FOUND THEN
    SELECT available INTO v_balance
    FROM public.wallet_balances
    WHERE user_id = v_user_id;
    RAISE EXCEPTION 'cover redesign costs 50 coins; available balance: %', COALESCE(v_balance, 0);
  END IF;

  RETURN v_balance;
END;
$$;

REVOKE ALL ON FUNCTION public.spend_cover_redesign() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.spend_cover_redesign() TO authenticated;
GRANT EXECUTE ON FUNCTION public.spend_cover_redesign() TO service_role;