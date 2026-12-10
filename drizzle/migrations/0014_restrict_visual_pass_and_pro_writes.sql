REVOKE ALL ON public.visual_ad_passes, public.pro_entitlements FROM anon, authenticated;
GRANT SELECT ON public.visual_ad_passes, public.pro_entitlements TO authenticated;
GRANT ALL ON public.visual_ad_passes, public.pro_entitlements TO service_role;