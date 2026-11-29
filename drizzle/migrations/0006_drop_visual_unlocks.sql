CREATE TABLE public.drop_visual_unlocks (
  user_id uuid NOT NULL,
  visual_id uuid NOT NULL REFERENCES public.drop_visuals(id) ON DELETE CASCADE,
  cost integer NOT NULL,
  producer_share integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, visual_id)
);
GRANT SELECT ON public.drop_visual_unlocks TO authenticated;
GRANT ALL ON public.drop_visual_unlocks TO service_role;
ALTER TABLE public.drop_visual_unlocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own unlocks" ON public.drop_visual_unlocks FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "ready visuals on visible stories are public" ON public.drop_visuals;
CREATE POLICY "producers read own visuals" ON public.drop_visuals FOR SELECT TO authenticated USING (producer_id = auth.uid());

CREATE OR REPLACE FUNCTION public.unlock_visual(_user_id uuid, _visual_id uuid, _cost integer, _producer_share integer)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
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
  RETURN v_balance;
END $$;
REVOKE ALL ON FUNCTION public.unlock_visual(uuid, uuid, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.unlock_visual(uuid, uuid, integer, integer) TO service_role;