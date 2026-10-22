INSERT INTO public.wallet_balances (user_id)
SELECT p.id FROM public.profiles p
LEFT JOIN public.wallet_balances w ON w.user_id = p.id
WHERE w.user_id IS NULL;