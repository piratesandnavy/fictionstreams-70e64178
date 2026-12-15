ALTER TABLE public.drop_visuals
  ADD COLUMN panel_urls text[] NOT NULL DEFAULT '{}'::text[];

ALTER TABLE public.drop_visuals
  ADD CONSTRAINT drop_visuals_panel_urls_valid
  CHECK (
    cardinality(panel_urls) = 0
    OR (kind = 'panel' AND cardinality(panel_urls) BETWEEN 2 AND 3)
  );

COMMENT ON COLUMN public.drop_visuals.panel_urls IS 'Ordered storage URLs for a 2–3 image storyboard cut; empty for single panels and videos.';