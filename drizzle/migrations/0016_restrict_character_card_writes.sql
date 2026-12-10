REVOKE ALL ON public.character_cards FROM anon,authenticated;
GRANT SELECT ON public.character_cards TO authenticated;
GRANT ALL ON public.character_cards TO service_role;