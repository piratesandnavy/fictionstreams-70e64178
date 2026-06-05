
-- Reader bookmarks: one row per user/story
CREATE TABLE public.reader_bookmarks (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  story_id text NOT NULL,
  branch_id text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, story_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.reader_bookmarks TO authenticated;
GRANT ALL ON public.reader_bookmarks TO service_role;

ALTER TABLE public.reader_bookmarks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users read own bookmarks" ON public.reader_bookmarks
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "users insert own bookmarks" ON public.reader_bookmarks
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users update own bookmarks" ON public.reader_bookmarks
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users delete own bookmarks" ON public.reader_bookmarks
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TRIGGER reader_bookmarks_touch_updated_at
  BEFORE UPDATE ON public.reader_bookmarks
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Reader highlights: one row per highlighted selection
CREATE TABLE public.reader_highlights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  story_id text NOT NULL,
  branch_id text NOT NULL,
  selected_text text NOT NULL,
  start_offset int NOT NULL,
  end_offset int NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX reader_highlights_user_story_idx
  ON public.reader_highlights (user_id, story_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.reader_highlights TO authenticated;
GRANT ALL ON public.reader_highlights TO service_role;

ALTER TABLE public.reader_highlights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users read own highlights" ON public.reader_highlights
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "users insert own highlights" ON public.reader_highlights
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users update own highlights" ON public.reader_highlights
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users delete own highlights" ON public.reader_highlights
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TRIGGER reader_highlights_touch_updated_at
  BEFORE UPDATE ON public.reader_highlights
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
