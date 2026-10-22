-- =========================================================
-- Phase 2 schema: stories, seasons, branches, stakes, wallet,
-- notifications, follows, reactions, notes
-- =========================================================

-- Enums
CREATE TYPE public.story_status AS ENUM ('upcoming','new','live','ending-soon','ended');
CREATE TYPE public.season_status AS ENUM ('upcoming','live','ended');
CREATE TYPE public.branch_weight AS ENUM ('high','mid','low');
CREATE TYPE public.stake_status AS ENUM ('pending','won','lost','refunded');
CREATE TYPE public.notification_kind AS ENUM ('round_settled','branch_canon','stake_won','stake_lost','reply','reaction','follow','system');

-- ---------- stories ----------
CREATE TABLE public.stories (
  id            TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  tagline       TEXT NOT NULL,
  synopsis      TEXT,
  author_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  gradient      TEXT NOT NULL DEFAULT 'from-accent/30 via-rose-200/40 to-violet-300/40',
  cover_url     TEXT,
  status        public.story_status NOT NULL DEFAULT 'new',
  tags          TEXT[] NOT NULL DEFAULT '{}',
  seasons_count INT NOT NULL DEFAULT 1,
  closes_at     TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.stories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.stories TO authenticated;
GRANT ALL ON public.stories TO service_role;
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "stories: public read" ON public.stories FOR SELECT USING (true);
CREATE POLICY "stories: author insert" ON public.stories FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id);
CREATE POLICY "stories: author update" ON public.stories FOR UPDATE TO authenticated USING (auth.uid() = author_id) WITH CHECK (auth.uid() = author_id);
CREATE POLICY "stories: author delete" ON public.stories FOR DELETE TO authenticated USING (auth.uid() = author_id);
CREATE INDEX idx_stories_status ON public.stories(status);
CREATE INDEX idx_stories_author ON public.stories(author_id);

-- ---------- seasons ----------
CREATE TABLE public.seasons (
  id          TEXT PRIMARY KEY,
  story_id    TEXT NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  number      TEXT NOT NULL,
  title       TEXT NOT NULL,
  status      public.season_status NOT NULL DEFAULT 'upcoming',
  ord         INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.seasons TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.seasons TO authenticated;
GRANT ALL ON public.seasons TO service_role;
ALTER TABLE public.seasons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "seasons: public read" ON public.seasons FOR SELECT USING (true);
CREATE POLICY "seasons: story author write" ON public.seasons FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.stories s WHERE s.id = seasons.story_id AND s.author_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.stories s WHERE s.id = seasons.story_id AND s.author_id = auth.uid()));
CREATE INDEX idx_seasons_story ON public.seasons(story_id);

-- ---------- branches ----------
CREATE TABLE public.branches (
  id                TEXT PRIMARY KEY,
  story_id          TEXT NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  season_id         TEXT REFERENCES public.seasons(id) ON DELETE SET NULL,
  parent_branch_id  TEXT REFERENCES public.branches(id) ON DELETE SET NULL,
  text              TEXT NOT NULL,
  author_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  weight            public.branch_weight NOT NULL DEFAULT 'mid',
  beat              TEXT,
  is_canon          BOOLEAN NOT NULL DEFAULT false,
  is_proposal       BOOLEAN NOT NULL DEFAULT false,
  vote_pct          INT NOT NULL DEFAULT 0,
  trending          BOOLEAN NOT NULL DEFAULT false,
  ord               INT NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.branches TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.branches TO authenticated;
GRANT ALL ON public.branches TO service_role;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "branches: public read" ON public.branches FOR SELECT USING (true);
CREATE POLICY "branches: author insert" ON public.branches FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id);
CREATE POLICY "branches: author update own" ON public.branches FOR UPDATE TO authenticated USING (auth.uid() = author_id) WITH CHECK (auth.uid() = author_id);
CREATE POLICY "branches: story author manages canon" ON public.branches FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.stories s WHERE s.id = branches.story_id AND s.author_id = auth.uid()));
CREATE INDEX idx_branches_story ON public.branches(story_id);
CREATE INDEX idx_branches_parent ON public.branches(parent_branch_id);
CREATE INDEX idx_branches_canon ON public.branches(story_id, is_canon, ord);
CREATE INDEX idx_branches_proposal ON public.branches(story_id, is_proposal);

-- ---------- branch_reactions ----------
CREATE TABLE public.branch_reactions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id  TEXT NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (branch_id, user_id, kind)
);
GRANT SELECT ON public.branch_reactions TO anon, authenticated;
GRANT INSERT, DELETE ON public.branch_reactions TO authenticated;
GRANT ALL ON public.branch_reactions TO service_role;
ALTER TABLE public.branch_reactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reactions: public read" ON public.branch_reactions FOR SELECT USING (true);
CREATE POLICY "reactions: own write" ON public.branch_reactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "reactions: own delete" ON public.branch_reactions FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX idx_reactions_branch ON public.branch_reactions(branch_id);

-- ---------- branch_notes ----------
CREATE TABLE public.branch_notes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id       TEXT NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  author_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  parent_note_id  UUID REFERENCES public.branch_notes(id) ON DELETE CASCADE,
  text            TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.branch_notes TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.branch_notes TO authenticated;
GRANT ALL ON public.branch_notes TO service_role;
ALTER TABLE public.branch_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notes: public read" ON public.branch_notes FOR SELECT USING (true);
CREATE POLICY "notes: own insert" ON public.branch_notes FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id);
CREATE POLICY "notes: own update" ON public.branch_notes FOR UPDATE TO authenticated USING (auth.uid() = author_id) WITH CHECK (auth.uid() = author_id);
CREATE POLICY "notes: own delete" ON public.branch_notes FOR DELETE TO authenticated USING (auth.uid() = author_id);
CREATE INDEX idx_notes_branch ON public.branch_notes(branch_id);

-- ---------- stakes ----------
CREATE TABLE public.stakes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  story_id    TEXT NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  branch_id   TEXT NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  amount      NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  status      public.stake_status NOT NULL DEFAULT 'pending',
  payout      NUMERIC(12,2),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  settled_at  TIMESTAMPTZ
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.stakes TO authenticated;
GRANT ALL ON public.stakes TO service_role;
ALTER TABLE public.stakes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "stakes: own read" ON public.stakes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "stakes: own insert" ON public.stakes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "stakes: own update" ON public.stakes FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX idx_stakes_user ON public.stakes(user_id, created_at DESC);
CREATE INDEX idx_stakes_branch ON public.stakes(branch_id);

-- ---------- wallet_balances ----------
CREATE TABLE public.wallet_balances (
  user_id     UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  available   NUMERIC(12,2) NOT NULL DEFAULT 1000.00,
  pending     NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_won   NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_lost  NUMERIC(12,2) NOT NULL DEFAULT 0,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.wallet_balances TO authenticated;
GRANT ALL ON public.wallet_balances TO service_role;
ALTER TABLE public.wallet_balances ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wallet: own read" ON public.wallet_balances FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- ---------- notifications ----------
CREATE TABLE public.notifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind        public.notification_kind NOT NULL,
  title       TEXT NOT NULL,
  body        TEXT,
  payload     JSONB NOT NULL DEFAULT '{}'::jsonb,
  read_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notif: own read" ON public.notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "notif: own update" ON public.notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "notif: own delete" ON public.notifications FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX idx_notif_user ON public.notifications(user_id, created_at DESC);

-- ---------- follows ----------
CREATE TABLE public.follows (
  follower_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  story_id    TEXT NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, story_id)
);
GRANT SELECT, INSERT, DELETE ON public.follows TO authenticated;
GRANT ALL ON public.follows TO service_role;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "follows: public read" ON public.follows FOR SELECT USING (true);
CREATE POLICY "follows: own write" ON public.follows FOR INSERT TO authenticated WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "follows: own delete" ON public.follows FOR DELETE TO authenticated USING (auth.uid() = follower_id);

-- ---------- helpers ----------
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

CREATE TRIGGER stories_touch BEFORE UPDATE ON public.stories
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Stake → wallet balance updater
CREATE OR REPLACE FUNCTION public.apply_stake_to_wallet()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Ensure wallet row exists
  INSERT INTO public.wallet_balances (user_id) VALUES (NEW.user_id)
    ON CONFLICT (user_id) DO NOTHING;

  IF TG_OP = 'INSERT' THEN
    UPDATE public.wallet_balances
      SET available = available - NEW.amount,
          pending   = pending + NEW.amount,
          updated_at = now()
      WHERE user_id = NEW.user_id;
  ELSIF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status <> 'pending' THEN
    IF NEW.status = 'won' THEN
      UPDATE public.wallet_balances
        SET pending   = pending - OLD.amount,
            available = available + COALESCE(NEW.payout, OLD.amount * 2),
            total_won = total_won + COALESCE(NEW.payout, OLD.amount * 2) - OLD.amount,
            updated_at = now()
        WHERE user_id = NEW.user_id;
    ELSIF NEW.status = 'lost' THEN
      UPDATE public.wallet_balances
        SET pending    = pending - OLD.amount,
            total_lost = total_lost + OLD.amount,
            updated_at = now()
        WHERE user_id = NEW.user_id;
    ELSIF NEW.status = 'refunded' THEN
      UPDATE public.wallet_balances
        SET pending   = pending - OLD.amount,
            available = available + OLD.amount,
            updated_at = now()
        WHERE user_id = NEW.user_id;
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER stakes_wallet_apply
  AFTER INSERT OR UPDATE ON public.stakes
  FOR EACH ROW EXECUTE FUNCTION public.apply_stake_to_wallet();

-- Auto-create a wallet on new user signup
CREATE OR REPLACE FUNCTION public.bootstrap_wallet()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.wallet_balances (user_id) VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END $$;

CREATE TRIGGER profiles_bootstrap_wallet
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.bootstrap_wallet();