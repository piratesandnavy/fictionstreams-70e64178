
-- 1) close_votes: restrict reads to own rows
DROP POLICY IF EXISTS "anyone signed in can read close votes" ON public.close_votes;
CREATE POLICY "users read their own close votes"
  ON public.close_votes FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 2) story_collaborators write policies
CREATE POLICY "story owner adds collaborators"
  ON public.story_collaborators FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.stories s
    WHERE s.id = story_collaborators.story_id AND s.author_id = auth.uid()
  ));

CREATE POLICY "owner or collaborator removes collaborator"
  ON public.story_collaborators FOR DELETE
  TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.stories s
      WHERE s.id = story_collaborators.story_id AND s.author_id = auth.uid()
    )
  );

-- 3) story_invitations write policies
CREATE POLICY "story owner creates invitations"
  ON public.story_invitations FOR INSERT
  TO authenticated
  WITH CHECK (
    invited_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.stories s
      WHERE s.id = story_invitations.story_id AND s.author_id = auth.uid()
    )
  );

CREATE POLICY "owner or invitee updates invitation"
  ON public.story_invitations FOR UPDATE
  TO authenticated
  USING (
    invitee_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.stories s
      WHERE s.id = story_invitations.story_id AND s.author_id = auth.uid()
    )
  )
  WITH CHECK (
    invitee_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.stories s
      WHERE s.id = story_invitations.story_id AND s.author_id = auth.uid()
    )
  );

CREATE POLICY "story owner deletes invitation"
  ON public.story_invitations FOR DELETE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.stories s
    WHERE s.id = story_invitations.story_id AND s.author_id = auth.uid()
  ));
