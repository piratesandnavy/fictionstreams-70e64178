
CREATE TABLE public.close_votes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  story_id text NOT NULL,
  round_key text NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (story_id, round_key, user_id)
);

CREATE INDEX close_votes_story_round_idx ON public.close_votes (story_id, round_key);

GRANT SELECT, INSERT ON public.close_votes TO authenticated;
GRANT ALL ON public.close_votes TO service_role;

ALTER TABLE public.close_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anyone signed in can read close votes"
  ON public.close_votes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "users can cast their own close vote"
  ON public.close_votes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

ALTER PUBLICATION supabase_realtime ADD TABLE public.close_votes;
