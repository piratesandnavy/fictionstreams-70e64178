CREATE TABLE public.ai_residents (
  user_id uuid PRIMARY KEY,
  persona text NOT NULL UNIQUE
);
GRANT ALL ON public.ai_residents TO service_role;
ALTER TABLE public.ai_residents ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.ai_coauthor_rounds (
  story_id text NOT NULL,
  round_key text NOT NULL,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (story_id, round_key)
);
GRANT ALL ON public.ai_coauthor_rounds TO service_role;
ALTER TABLE public.ai_coauthor_rounds ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.ai_coauthor_actions (
  story_id text NOT NULL,
  round_key text NOT NULL,
  persona text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('proposal','vote')),
  branch_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (story_id, round_key, persona, kind)
);
GRANT ALL ON public.ai_coauthor_actions TO service_role;
ALTER TABLE public.ai_coauthor_actions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.ai_coauthor_state (
  id text PRIMARY KEY,
  lease_until timestamptz,
  paused_reason text,
  paused_at timestamptz
);
GRANT ALL ON public.ai_coauthor_state TO service_role;
ALTER TABLE public.ai_coauthor_state ENABLE ROW LEVEL SECURITY;
INSERT INTO public.ai_coauthor_state (id) VALUES ('main') ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.acquire_ai_coauthor_lease(p_seconds integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ok boolean;
BEGIN
  UPDATE public.ai_coauthor_state SET lease_until = now() + make_interval(secs => p_seconds)
   WHERE id = 'main' AND paused_reason IS NULL AND (lease_until IS NULL OR lease_until < now())
   RETURNING true INTO ok;
  RETURN COALESCE(ok, false);
END $$;
REVOKE ALL ON FUNCTION public.acquire_ai_coauthor_lease(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.acquire_ai_coauthor_lease(integer) TO service_role;

CREATE OR REPLACE FUNCTION public.ai_resident_vote(p_user_id uuid, p_story_id text, p_branch_id text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_story public.stories%ROWTYPE; v_key text; v_rows int;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.ai_residents WHERE user_id = p_user_id) THEN RAISE EXCEPTION 'Not a resident AI'; END IF;
  SELECT * INTO v_story FROM public.stories WHERE id = p_story_id FOR UPDATE;
  IF NOT FOUND OR v_story.archived_at IS NOT NULL OR v_story.status = 'ended' THEN RETURN false; END IF;
  SELECT id INTO v_key FROM public.branches WHERE story_id = p_story_id AND is_canon ORDER BY ord DESC, id LIMIT 1;
  v_key := COALESCE(v_key, '__genesis__');
  IF NOT EXISTS (SELECT 1 FROM public.branches WHERE id = p_branch_id AND story_id = p_story_id AND is_proposal AND NOT is_canon AND author_id <> p_user_id) THEN RETURN false; END IF;
  INSERT INTO public.story_votes (story_id, round_key, user_id, branch_id) VALUES (p_story_id, v_key, p_user_id, p_branch_id)
  ON CONFLICT (story_id, round_key, user_id) DO NOTHING;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  RETURN v_rows > 0;
END $$;
REVOKE ALL ON FUNCTION public.ai_resident_vote(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ai_resident_vote(uuid, text, text) TO service_role;