## Changes

### 1. Larger "collaborative micro-fiction" tagline
`src/routes/index.tsx` (line 227): bump from `text-[15px]` to `text-[20px]` (and the subline from `text-[12px]` to `text-[13px]` for balance). Keep serif + lowercase.

### 2. Remove test stories from the database
Migration deletes the seeded test rows: `e2e-ynzqj7`, `e2e-1kuaai`, `my-story-ohvw`, `my-story` (titles "e2e ...", "test" tagline, and the duplicate "my story" rows). Real demo stories (1001 nights, saltwater gospel, the neon drift, the long quiet, low orbit, before the static) stay.

### 3. Featured/detail card too tall on mobile + move stats inside image
On `src/routes/index.tsx` `StoryCard` (lines 327–385):
- Change image aspect from `aspect-[3/4]` to `aspect-[4/5]` so it's noticeably shorter on a 390px viewport.
- Move the stats row (`authors · ★ · seasons · tags`) from below the card into the image's bottom overlay, sitting under the title row. Stats render in `text-background/80` on the existing dark gradient.
- Keep `tagline` and the italic `currentBeat` quote below the image.
- Rails (`Rail` component) are not touched — only the large discovery card.

No backend logic changes beyond the delete migration.
