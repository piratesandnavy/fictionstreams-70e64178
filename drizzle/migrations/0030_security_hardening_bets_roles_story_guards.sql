-- 1) Bets must be covered by the bettor's available stars.
CREATE OR REPLACE FUNCTION public.apply_stake_to_wallet()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.wallet_balances (user_id) VALUES (NEW.user_id)
    ON CONFLICT (user_id) DO NOTHING;

  IF TG_OP = 'INSERT' THEN
    UPDATE public.wallet_balances
      SET available = available - NEW.amount,
          pending   = pending + NEW.amount,
          updated_at = now()
      WHERE user_id = NEW.user_id AND available >= NEW.amount;
    IF NOT FOUND THEN RAISE EXCEPTION 'Not enough stars for this bet'; END IF;
  ELSIF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status <> 'pending' THEN
    IF NEW.status = 'won' THEN
      UPDATE public.wallet_balances
        SET pending   = pending - OLD.amount,
            available = available + COALESCE(NEW.payout, OLD.amount * 2),
            total_won = total_won + COALESCE(NEW.payout, OLD.amount * 2) - OLD.amount,
            updated_at = now()
        WHERE user_id = NEW.user_id;
    ELSIF NEW.status = 'lost' THEN
      UPDATE public.wallet_balances
        SET pending    = pending - OLD.amount,
            total_lost = total_lost + OLD.amount,
            updated_at = now()
        WHERE user_id = NEW.user_id;
    ELSIF NEW.status = 'refunded' THEN
      UPDATE public.wallet_balances
        SET pending   = pending - OLD.amount,
            available = available + OLD.amount,
            updated_at = now()
        WHERE user_id = NEW.user_id;
    END IF;
  END IF;
  RETURN NEW;
END $function$;

-- 2) Authors cannot end, archive or delete a story while bets on it are unsettled.
CREATE OR REPLACE FUNCTION public.protect_open_bets()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.role() = 'authenticated'
     AND (TG_OP = 'DELETE'
          OR (NEW.status = 'ended' AND OLD.status IS DISTINCT FROM 'ended')
          OR (NEW.archived_at IS NOT NULL AND OLD.archived_at IS NULL))
     AND EXISTS (SELECT 1 FROM public.stakes WHERE story_id = OLD.id AND status = 'pending')
  THEN
    RAISE EXCEPTION 'Resolve pending rounds before ending, archiving or deleting this story';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $function$;
REVOKE EXECUTE ON FUNCTION public.protect_open_bets() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS protect_open_bets ON public.stories;
CREATE TRIGGER protect_open_bets BEFORE UPDATE OR DELETE ON public.stories
  FOR EACH ROW EXECUTE FUNCTION public.protect_open_bets();

-- 3) Role checks answer only for the caller's own account (or trusted server code).
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT (_user_id = (SELECT auth.uid()) OR COALESCE(auth.role(), 'service_role') = 'service_role')
    AND EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = _user_id AND role = _role
    )
$function$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated, service_role;