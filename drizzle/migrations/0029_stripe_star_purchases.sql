CREATE TABLE public.star_purchases (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 provider text NOT NULL DEFAULT 'stripe',
 checkout_session_id text NOT NULL UNIQUE,
 package_id text NOT NULL,
 stars integer NOT NULL CHECK (stars > 0),
 amount_cents integer NOT NULL CHECK (amount_cents >= 0),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX star_purchases_user_created_idx ON public.star_purchases(user_id, created_at DESC);
REVOKE ALL ON public.star_purchases FROM anon, authenticated;
GRANT SELECT ON public.star_purchases TO authenticated;
GRANT ALL ON public.star_purchases TO service_role;
ALTER TABLE public.star_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Readers view own star purchases" ON public.star_purchases FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE FUNCTION public.credit_star_purchase(_user_id uuid, _session_id text, _package_id text, _stars integer, _amount_cents integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 INSERT INTO public.star_purchases(user_id, checkout_session_id, package_id, stars, amount_cents)
 VALUES (_user_id, _session_id, _package_id, _stars, _amount_cents)
 ON CONFLICT (checkout_session_id) DO NOTHING;
 IF NOT FOUND THEN RETURN false; END IF;
 INSERT INTO public.wallet_balances(user_id) VALUES (_user_id) ON CONFLICT (user_id) DO NOTHING;
 UPDATE public.wallet_balances SET available = available + _stars, updated_at = now() WHERE user_id = _user_id;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.credit_star_purchase(uuid, text, text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.credit_star_purchase(uuid, text, text, integer, integer) TO service_role;