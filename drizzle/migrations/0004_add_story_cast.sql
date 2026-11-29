ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS story_cast jsonb NOT NULL DEFAULT '[]'::jsonb;
COMMENT ON COLUMN public.stories.story_cast IS 'Auto-extracted character anchors: [{name, anchor}]';