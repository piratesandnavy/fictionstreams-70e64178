CREATE TABLE public.author_follows (
  follower_id uuid NOT NULL,
  author_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, author_id)
);

GRANT SELECT, INSERT, DELETE ON public.author_follows TO authenticated;
GRANT SELECT ON public.author_follows TO anon;
GRANT ALL ON public.author_follows TO service_role;

ALTER TABLE public.author_follows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "author_follows: public read"
  ON public.author_follows FOR SELECT TO public USING (true);
CREATE POLICY "author_follows: own insert"
  ON public.author_follows FOR INSERT TO authenticated WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "author_follows: own delete"
  ON public.author_follows FOR DELETE TO authenticated USING (auth.uid() = follower_id);

CREATE INDEX author_follows_author_idx ON public.author_follows(author_id);

-- Allow signed-in users to write notifications addressed to themselves.
CREATE POLICY "notif: own insert"
  ON public.notifications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);