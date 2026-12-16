CREATE TABLE public.content_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('branch','visual','lounge_message')),
  target_id text NOT NULL,
  story_id text NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (reason IN ('sexual','minors','hate','harassment','violence','spam','other')),
  note text CHECK (note IS NULL OR char_length(note) <= 500),
  snapshot text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','dismissed','removed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolved_by uuid,
  UNIQUE (reporter_id, target_type, target_id)
);
CREATE INDEX content_reports_open_idx ON public.content_reports (status, created_at DESC);
CREATE INDEX content_reports_target_idx ON public.content_reports (target_type, target_id);
CREATE INDEX content_reports_story_idx ON public.content_reports (story_id);
GRANT ALL ON public.content_reports TO service_role;
ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.content_reports IS 'Service-role only: reader reports, written and resolved through file_content_report / resolve_content_report.';

ALTER TABLE public.drop_visuals ADD COLUMN hidden_at timestamptz;
ALTER TABLE public.lounge_messages ADD COLUMN hidden_at timestamptz;

DROP POLICY "lounge messages read" ON public.lounge_messages;
CREATE POLICY "lounge messages read" ON public.lounge_messages FOR SELECT TO anon, authenticated
  USING (hidden_at IS NULL AND EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id));

CREATE FUNCTION public.file_content_report(_reporter uuid, _target_type text, _target_id text, _reason text, _note text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_story text; v_owner uuid; v_snapshot text; v_rows int; v_count int; v_hidden boolean := false;
BEGIN
  IF _target_type = 'branch' THEN
    SELECT story_id, author_id, text INTO v_story, v_owner, v_snapshot FROM branches WHERE id = _target_id;
  ELSIF _target_type = 'visual' THEN
    SELECT story_id, producer_id, kind || ' · ' || style INTO v_story, v_owner, v_snapshot FROM drop_visuals WHERE id = _target_id::uuid AND status = 'ready';
  ELSIF _target_type = 'lounge_message' THEN
    SELECT story_id, author_id, text INTO v_story, v_owner, v_snapshot FROM lounge_messages WHERE id = _target_id::uuid;
  ELSE
    RAISE EXCEPTION 'unknown_target';
  END IF;
  IF v_story IS NULL THEN RAISE EXCEPTION 'target_not_found'; END IF;
  IF v_owner = _reporter THEN RAISE EXCEPTION 'own_content'; END IF;

  INSERT INTO content_reports (reporter_id, target_type, target_id, story_id, reason, note, snapshot)
  VALUES (_reporter, _target_type, _target_id, v_story, _reason, NULLIF(btrim(coalesce(_note, '')), ''), v_snapshot)
  ON CONFLICT (reporter_id, target_type, target_id) DO NOTHING;
  GET DIAGNOSTICS v_rows = ROW_COUNT;

  SELECT count(*) INTO v_count FROM content_reports
   WHERE target_type = _target_type AND target_id = _target_id AND status = 'open';
  -- Written drops carry votes and bets, so only a moderator may take them down.
  IF v_count >= 3 AND _target_type = 'visual' THEN
    UPDATE drop_visuals SET hidden_at = coalesce(hidden_at, now()) WHERE id = _target_id::uuid;
    v_hidden := true;
  ELSIF v_count >= 3 AND _target_type = 'lounge_message' THEN
    UPDATE lounge_messages SET hidden_at = coalesce(hidden_at, now()) WHERE id = _target_id::uuid;
    v_hidden := true;
  END IF;
  RETURN jsonb_build_object('duplicate', v_rows = 0, 'hidden', v_hidden);
END $$;
REVOKE ALL ON FUNCTION public.file_content_report(uuid, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.file_content_report(uuid, text, text, text, text) TO service_role;

CREATE FUNCTION public.resolve_content_report(_moderator uuid, _target_type text, _target_id text, _action text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_rows int;
BEGIN
  IF NOT (has_role(_moderator, 'admin') OR has_role(_moderator, 'moderator')) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF _action NOT IN ('remove','dismiss') OR _target_type NOT IN ('branch','visual','lounge_message') THEN RAISE EXCEPTION 'bad_request'; END IF;
  IF _action = 'remove' THEN
    IF _target_type = 'branch' THEN
      UPDATE branches SET text = '[Removed for breaking the community rules.]' WHERE id = _target_id;
    ELSIF _target_type = 'visual' THEN
      UPDATE drop_visuals SET hidden_at = coalesce(hidden_at, now()) WHERE id = _target_id::uuid;
    ELSE
      UPDATE lounge_messages SET hidden_at = coalesce(hidden_at, now()) WHERE id = _target_id::uuid;
    END IF;
  ELSE
    IF _target_type = 'visual' THEN
      UPDATE drop_visuals SET hidden_at = NULL WHERE id = _target_id::uuid;
    ELSIF _target_type = 'lounge_message' THEN
      UPDATE lounge_messages SET hidden_at = NULL WHERE id = _target_id::uuid;
    END IF;
  END IF;
  UPDATE content_reports
     SET status = CASE WHEN _action = 'remove' THEN 'removed' ELSE 'dismissed' END, resolved_at = now(), resolved_by = _moderator
   WHERE target_type = _target_type AND target_id = _target_id AND status = 'open';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  RETURN v_rows;
END $$;
REVOKE ALL ON FUNCTION public.resolve_content_report(uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_content_report(uuid, text, text, text) TO service_role;

CREATE FUNCTION public.protect_removed_branch_text() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.text = '[Removed for breaking the community rules.]' AND NEW.text IS DISTINCT FROM OLD.text THEN
    RAISE EXCEPTION 'This drop was removed and can no longer be edited';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER protect_removed_branch_text BEFORE UPDATE OF text ON public.branches
  FOR EACH ROW EXECUTE FUNCTION public.protect_removed_branch_text();