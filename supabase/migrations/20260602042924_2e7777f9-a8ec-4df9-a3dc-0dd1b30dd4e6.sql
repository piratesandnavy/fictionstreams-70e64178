ALTER TABLE public.stories
  ADD COLUMN IF NOT EXISTS contributors_count INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS stakes_display TEXT NOT NULL DEFAULT '0';

UPDATE public.stories SET contributors_count = 412, stakes_display = '27.1k' WHERE id = 'the-neon-drift';
UPDATE public.stories SET contributors_count = 47,  stakes_display = '1.2k'  WHERE id = 'saltwater-gospel';
UPDATE public.stories SET contributors_count = 218, stakes_display = '14.6k' WHERE id = 'the-long-quiet';
UPDATE public.stories SET contributors_count = 96,  stakes_display = '5.8k'  WHERE id = 'low-orbit';
UPDATE public.stories SET contributors_count = 312, stakes_display = '22.4k' WHERE id = 'before-the-static';