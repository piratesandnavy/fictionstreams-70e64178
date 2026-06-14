
-- Co-author collaborators + invitations
CREATE TYPE public.story_collaborator_role AS ENUM ('co_author','editor','viewer');
CREATE TYPE public.invitation_status AS ENUM ('pending','accepted','declined','revoked','expired');

-- Extend notification kinds for invites
ALTER TYPE public.notification_kind ADD VALUE IF NOT EXISTS 'collab_invite';
ALTER TYPE public.notification_kind ADD VALUE IF NOT EXISTS 'collab_accepted';

CREATE TABLE public.story_collaborators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id text NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.story_collaborator_role NOT NULL DEFAULT 'co_author',
  invited_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (story_id, user_id)
);

GRANT SELECT ON public.story_collaborators TO authenticated;
GRANT ALL ON public.story_collaborators TO service_role;
ALTER TABLE public.story_collaborators ENABLE ROW LEVEL SECURITY;

CREATE POLICY "collab visible to member or story owner"
  ON public.story_collaborators FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.author_id = auth.uid())
  );

CREATE TABLE public.story_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id text NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  invited_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invitee_email text,
  invitee_handle text,
  invitee_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  role public.story_collaborator_role NOT NULL DEFAULT 'co_author',
  token text NOT NULL UNIQUE,
  status public.invitation_status NOT NULL DEFAULT 'pending',
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '14 days'),
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.story_invitations TO authenticated;
GRANT ALL ON public.story_invitations TO service_role;
ALTER TABLE public.story_invitations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "invitations visible to story owner or invitee"
  ON public.story_invitations FOR SELECT TO authenticated
  USING (
    invited_by = auth.uid()
    OR invitee_user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.author_id = auth.uid())
  );

CREATE INDEX story_invitations_token_idx ON public.story_invitations(token);
CREATE INDEX story_invitations_story_idx ON public.story_invitations(story_id);
CREATE INDEX story_collaborators_user_idx ON public.story_collaborators(user_id);
