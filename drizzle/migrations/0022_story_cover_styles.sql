ALTER TABLE public.stories ADD COLUMN cover_style text;

UPDATE public.stories AS s
SET cover_style = COALESCE(
  (
    SELECT CASE cc.style
      WHEN 'graphic novel noir' THEN 'noir'
      WHEN 'vintage manga' THEN 'manga'
      WHEN 'dark fantasy' THEN 'comic'
      WHEN 'watercolor' THEN 'watercolor'
      WHEN 'retro anime' THEN 'anime'
      WHEN 'pixel' THEN 'pixel'
      WHEN 'claymation' THEN 'claymation'
      WHEN 'comic' THEN 'comic'
      WHEN 'manga' THEN 'manga'
      WHEN 'anime' THEN 'anime'
      WHEN 'noir' THEN 'noir'
      WHEN 'photoreal' THEN 'photoreal'
      ELSE NULL
    END
    FROM public.character_cards AS cc
    WHERE cc.story_id = s.id AND cc.status <> 'failed'
    ORDER BY cc.created_at
    LIMIT 1
  ),
  CASE
    WHEN s.tags && ARRAY['horror','sci-fi','fantasy','noir','thriller','mystery','adventure','young-adult']::text[] THEN 'manga'
    ELSE 'watercolor'
  END
)
WHERE s.cover_style IS NULL;

ALTER TABLE public.stories
ADD CONSTRAINT stories_cover_style_check
CHECK (cover_style IS NULL OR cover_style IN ('pixel','claymation','comic','manga','anime','noir','watercolor','photoreal'));

COMMENT ON COLUMN public.stories.cover_style IS 'Author-selected cover art style; default visual identity for Producer Studio.';