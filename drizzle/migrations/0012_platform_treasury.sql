CREATE TABLE public.platform_treasury_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text NOT NULL,
  source_id uuid,
  payer_id uuid,
  amount numeric NOT NULL CHECK (amount >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.platform_treasury_ledger TO service_role;
ALTER TABLE public.platform_treasury_ledger ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.unlock_visual(_user_id uuid, _visual_id uuid, _cost integer, _producer_share integer)
 RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_producer uuid; v_balance numeric;
BEGIN
  SELECT producer_id INTO v_producer FROM public.drop_visuals WHERE id = _visual_id AND status = 'ready';
  IF v_producer IS NULL THEN RAISE EXCEPTION 'visual not found'; END IF;
  IF v_producer = _user_id THEN RAISE EXCEPTION 'already yours'; END IF;
  INSERT INTO public.drop_visual_unlocks (user_id, visual_id, cost, producer_share)
  VALUES (_user_id, _visual_id, _cost, _producer_share) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN RETURN NULL; END IF;
  UPDATE public.wallet_balances SET available = available - _cost, updated_at = now()
  WHERE user_id = _user_id AND available >= _cost RETURNING available INTO v_balance;
  IF NOT FOUND THEN RAISE EXCEPTION 'not enough coins'; END IF;
  UPDATE public.wallet_balances SET available = available + _producer_share, updated_at = now() WHERE user_id = v_producer;
  IF _cost - _producer_share > 0 THEN
    INSERT INTO public.platform_treasury_ledger (source, source_id, payer_id, amount)
    VALUES ('visual_unlock', _visual_id, _user_id, _cost - _producer_share);
  END IF;
  RETURN v_balance;
END $function$;
REVOKE ALL ON FUNCTION public.unlock_visual(uuid, uuid, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.unlock_visual(uuid, uuid, integer, integer) TO service_role;