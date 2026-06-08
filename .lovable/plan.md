## Problem

On the reader gate (`src/routes/s.$storyId.read.tsx`, ~lines 442–448), the cover image and title overlap badly:

- The title `<h1>` uses the default foreground color (near-black on the cream theme) and sits directly on top of a dark, busy illustration. Letters disappear into the artwork.
- The scrim is `bg-gradient-to-t from-background via-background/40 to-background/10` — too weak at the top, so there's no protected band behind the title.
- The title is anchored bottom-left over the image, so it competes with the focal subjects (faces, lodge) instead of having its own zone.

## Fix

Stop overlaying the title on the image. Give it a dedicated, legible zone underneath the cover, keeping the cover purely visual — same approach as `StoryHeader.tsx`, which already does this correctly elsewhere in the app.

Concretely, in the gate block:

1. Remove the absolute-positioned title/tagline overlay (lines 445–448) and remove the heavy scrim (line 444). Keep a very light bottom-only gradient on the image only if needed for the meta chip.
2. Move `<h1>` + tagline into the card body, above the meta row (line 451):
   - `h1`: `font-serif text-3xl lowercase leading-tight text-foreground` in a `px-5 pt-4` block.
   - tagline: `text-[13px] text-foreground/60 lowercase mt-1`.
3. Reduce the cover aspect from `16/10` to `16/9` so the image breathes and the card feels intentional rather than cropped.

Result: title is full-contrast cream-on-black text in its own band, cover image is fully visible and uncropped by typography, and the card reads as cover → title → meta → actions — same hierarchy as the story page.

## Out of scope

- Other surfaces (`StoryHeader`, discovery cards) — they already separate title from cover.
- Typography scale, font choice, lowercase styling — unchanged.
- The gate's action buttons and meta row.
