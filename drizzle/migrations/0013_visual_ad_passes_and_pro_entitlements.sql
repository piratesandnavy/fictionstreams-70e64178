CREATE TABLE public.visual_ad_passes (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 visual_id uuid NOT NULL REFERENCES public.drop_visuals(id) ON DELETE CASCADE,
 provider text NOT NULL,
 provider_event_id text NOT NULL,
 granted_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (user_id, visual_id),
 UNIQUE (provider, provider_event_id)
);
GRANT SELECT ON public.visual_ad_passes TO authenticated;
GRANT ALL ON public.visual_ad_passes TO service_role;
ALTER TABLE public.visual_ad_passes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Readers view own ad passes" ON public.visual_ad_passes FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX visual_ad_passes_user_granted_idx ON public.visual_ad_passes(user_id, granted_at DESC);
CREATE INDEX visual_ad_passes_visual_idx ON public.visual_ad_passes(visual_id);
CREATE TABLE public.pro_entitlements (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 provider text NOT NULL,
 subscription_id text NOT NULL,
 active_until timestamptz NOT NULL,
 revoked_at timestamptz,
 UNIQUE (provider, subscription_id)
);
GRANT SELECT ON public.pro_entitlements TO authenticated;
GRANT ALL ON public.pro_entitlements TO service_role;
ALTER TABLE public.pro_entitlements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Readers view own Pro entitlement" ON public.pro_entitlements FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE FUNCTION public.visual_access_context(_user_id uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
 SELECT jsonb_build_object(
  'isPro', EXISTS (SELECT 1 FROM public.pro_entitlements WHERE user_id = _user_id AND revoked_at IS NULL AND active_until > now()),
  'passes', COALESCE((SELECT jsonb_agg(visual_id) FROM public.visual_ad_passes WHERE user_id = _user_id), '[]'::jsonb),
  'adCompletions', COALESCE((SELECT jsonb_agg(granted_at ORDER BY granted_at) FROM public.visual_ad_passes WHERE user_id = _user_id AND granted_at > now() - interval '24 hours'), '[]'::jsonb)
 );
$$;
REVOKE ALL ON FUNCTION public.visual_access_context(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.visual_access_context(uuid) TO service_role;
CREATE FUNCTION public.grant_verified_visual_ad_pass(_user_id uuid, _visual_id uuid, _provider text, _event_id text) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE prior public.visual_ad_passes; n integer; oldest timestamptz;
BEGIN
 IF length(trim(_provider)) NOT BETWEEN 1 AND 80 OR length(trim(_event_id)) NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'Invalid reward receipt'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_user_id::text, 41));
 SELECT * INTO prior FROM public.visual_ad_passes WHERE provider = _provider AND provider_event_id = _event_id;
 IF FOUND THEN
  IF prior.user_id <> _user_id OR prior.visual_id <> _visual_id THEN RAISE EXCEPTION 'Receipt already used'; END IF;
  RETURN jsonb_build_object('ok', true, 'alreadyGranted', true);
 END IF;
 IF NOT EXISTS (SELECT 1 FROM public.drop_visuals v JOIN public.stories s ON s.id = v.story_id WHERE v.id = _visual_id AND v.status = 'ready' AND s.archived_at IS NULL) THEN RAISE EXCEPTION 'Visual unavailable'; END IF;
 IF EXISTS (SELECT 1 FROM public.visual_ad_passes WHERE user_id = _user_id AND visual_id = _visual_id) OR EXISTS (SELECT 1 FROM public.drop_visual_unlocks WHERE user_id = _user_id AND visual_id = _visual_id) OR EXISTS (SELECT 1 FROM public.drop_visuals WHERE id = _visual_id AND producer_id = _user_id) THEN RETURN jsonb_build_object('ok', true, 'alreadyGranted', true); END IF;
 IF EXISTS (SELECT 1 FROM public.pro_entitlements WHERE user_id = _user_id AND revoked_at IS NULL AND active_until > now()) THEN RETURN jsonb_build_object('ok', true, 'alreadyGranted', true); END IF;
 SELECT count(*), min(granted_at) INTO n, oldest FROM public.visual_ad_passes WHERE user_id = _user_id AND granted_at > now() - interval '24 hours';
 IF n >= 4 THEN RETURN jsonb_build_object('ok', false, 'reason', 'cooldown', 'readyAt', oldest + interval '24 hours'); END IF;
 INSERT INTO public.visual_ad_passes(user_id, visual_id, provider, provider_event_id) VALUES (_user_id, _visual_id, _provider, _event_id);
 RETURN jsonb_build_object('ok', true, 'alreadyGranted', false);
END;
$$;
REVOKE ALL ON FUNCTION public.grant_verified_visual_ad_pass(uuid, uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_verified_visual_ad_pass(uuid, uuid, text, text) TO service_role;
COMMENT ON FUNCTION public.grant_verified_visual_ad_pass(uuid, uuid, text, text) IS 'Call only after verifying a provider completion signature and binding its receipt to this account and visual. Never expose as a client completion endpoint.';