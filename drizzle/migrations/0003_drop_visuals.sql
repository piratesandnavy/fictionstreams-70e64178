CREATE TABLE public.drop_visuals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id text NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  branch_id text NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  producer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('panel','video')),
  style text NOT NULL,
  framing text NOT NULL,
  mood text NOT NULL,
  media_url text,
  job_id text,
  status text NOT NULL DEFAULT 'rendering' CHECK (status IN ('rendering','ready','failed')),
  cost integer NOT NULL DEFAULT 0,
  is_founding boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX drop_visuals_branch_idx ON public.drop_visuals(branch_id);
CREATE INDEX drop_visuals_producer_idx ON public.drop_visuals(producer_id, created_at);
CREATE UNIQUE INDEX drop_visuals_one_founding ON public.drop_visuals(branch_id, kind) WHERE is_founding;

GRANT SELECT ON public.drop_visuals TO anon, authenticated;
GRANT ALL ON public.drop_visuals TO service_role;
ALTER TABLE public.drop_visuals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ready visuals on visible stories are public" ON public.drop_visuals FOR SELECT TO anon, authenticated
USING (
  (status = 'ready' AND EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.archived_at IS NULL))
  OR producer_id = auth.uid()
);

CREATE TABLE public.drop_visual_votes (
  visual_id uuid NOT NULL REFERENCES public.drop_visuals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (visual_id, user_id)
);
GRANT SELECT ON public.drop_visual_votes TO anon, authenticated;
GRANT INSERT, DELETE ON public.drop_visual_votes TO authenticated;
GRANT ALL ON public.drop_visual_votes TO service_role;
ALTER TABLE public.drop_visual_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "votes on public visuals are readable" ON public.drop_visual_votes FOR SELECT TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.drop_visuals v WHERE v.id = visual_id AND v.status = 'ready'));
CREATE POLICY "users cast own vote" ON public.drop_visual_votes FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.drop_visuals v WHERE v.id = visual_id AND v.status = 'ready'));
CREATE POLICY "users remove own vote" ON public.drop_visual_votes FOR DELETE TO authenticated
USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.spend_visual_coins(_user_id uuid, _cost integer)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_balance numeric;
BEGIN
  UPDATE public.wallet_balances SET available = available - _cost, updated_at = now()
  WHERE user_id = _user_id AND available >= _cost RETURNING available INTO v_balance;
  IF NOT FOUND THEN RAISE EXCEPTION 'not enough coins'; END IF;
  RETURN v_balance;
END $$;
REVOKE ALL ON FUNCTION public.spend_visual_coins(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.spend_visual_coins(uuid, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.refund_visual_coins(_user_id uuid, _cost integer)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  UPDATE public.wallet_balances SET available = available + _cost, updated_at = now() WHERE user_id = _user_id;
$$;
REVOKE ALL ON FUNCTION public.refund_visual_coins(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refund_visual_coins(uuid, integer) TO service_role;