
-- Extend notification kinds
ALTER TYPE public.notification_kind ADD VALUE IF NOT EXISTS 'invite_pending';
ALTER TYPE public.notification_kind ADD VALUE IF NOT EXISTS 'season_opened';
ALTER TYPE public.notification_kind ADD VALUE IF NOT EXISTS 'vote_opened';
ALTER TYPE public.notification_kind ADD VALUE IF NOT EXISTS 'vote_resolved';
ALTER TYPE public.notification_kind ADD VALUE IF NOT EXISTS 'publish_live';
ALTER TYPE public.notification_kind ADD VALUE IF NOT EXISTS 'mention';

-- Device tokens (Expo for iOS/Android, Web Push for browsers)
CREATE TABLE IF NOT EXISTS public.user_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('ios','android','web')),
  device_id text NOT NULL,
  expo_push_token text,
  web_push_subscription jsonb,
  enabled boolean NOT NULL DEFAULT true,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, device_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_devices TO authenticated;
GRANT ALL ON public.user_devices TO service_role;

ALTER TABLE public.user_devices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_devices owner all"
  ON public.user_devices FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER user_devices_touch_updated_at
  BEFORE UPDATE ON public.user_devices
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX user_devices_user_idx ON public.user_devices(user_id) WHERE enabled = true;

-- Per-user preferences
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  push_enabled boolean NOT NULL DEFAULT true,
  quiet_hours_start text,
  quiet_hours_end text,
  prefs jsonb NOT NULL DEFAULT '{
    "collab_invite": true,
    "collab_accepted": true,
    "invite_pending": true,
    "reply": true,
    "reaction": false,
    "follow": true,
    "stake_won": true,
    "stake_lost": false,
    "round_settled": true,
    "branch_canon": true,
    "season_opened": true,
    "vote_opened": true,
    "vote_resolved": true,
    "publish_live": true,
    "mention": true,
    "system": true
  }'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.notification_preferences TO authenticated;
GRANT ALL ON public.notification_preferences TO service_role;

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notif_prefs owner all"
  ON public.notification_preferences FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER notif_prefs_touch_updated_at
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
