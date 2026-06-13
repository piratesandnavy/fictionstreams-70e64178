CREATE TABLE public.wallet_rewards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null,
  amount integer not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (user_id, reason)
);

GRANT SELECT ON public.wallet_rewards TO authenticated;
GRANT ALL ON public.wallet_rewards TO service_role;

ALTER TABLE public.wallet_rewards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users read own rewards"
  ON public.wallet_rewards FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);