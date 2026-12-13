ALTER TABLE public.stories
DROP CONSTRAINT stories_cover_style_check;

ALTER TABLE public.stories
ADD CONSTRAINT stories_cover_style_check
CHECK (cover_style IS NULL OR cover_style IN (
  'pixel', 'claymation', 'comic', 'manga', 'anime', 'noir', 'watercolor', 'photoreal',
  'color-manga', 'dark-fantasy', 'cyberpunk', 'graphic-novel', 'oil-painting', 'retro-sci-fi'
));

COMMENT ON COLUMN public.stories.cover_style IS 'Author-selected cover art style; default visual identity for Producer Studio. Pro-exclusive styles require an active entitlement when selected or generated.';