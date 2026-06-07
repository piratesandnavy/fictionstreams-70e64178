ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS archived_at timestamptz;
CREATE INDEX IF NOT EXISTS idx_stories_active ON public.stories (created_at) WHERE archived_at IS NULL;