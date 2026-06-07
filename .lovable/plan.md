## Investigation

Reader mode is fully built — `src/routes/s.$storyId.read.tsx` renders a clean article with uniform `fontSize` (no per-beat size variations) plus `ReaderSettings` (size, theme, family, reduce-motion), `ReaderProgress`, `BeatSelectionBar`, copy-link, etc.

Two separate problems made it look "missing":

### 1. Typing `/read` directly → 404 (expected)
The reader lives at `/s/<storyId>/read`, not `/read`. The "read" pill on `StoryHeader` correctly links to `/s/$storyId/read` with params. Not a bug — just a wrong URL in the address bar.

### 2. Clicking "read" shows the story page, not the reader (real bug)
File layout in `src/routes/`:
- `s.$storyId.tsx` → `/s/$storyId` (story page)
- `s.$storyId.read.tsx` → `/s/$storyId/read` (reader)

In TanStack file routing, because a child path (`.read`) exists, `s.$storyId.tsx` is treated as the **layout** for the `/s/$storyId` subtree. It currently renders the full story page UI but never renders `<Outlet />`, so when the user navigates to `/read` the child route matches but its UI is shadowed by the parent's story-page content. I confirmed this in the preview: URL is `/s/symphonie-7eme/read`, screen still shows the story page (cover, "read" pill, contributors, beats).

## Fix

Convert `s.$storyId.tsx` from a content-route-that-accidentally-became-a-layout into a proper leaf, using TanStack's `.index` convention:

1. Rename `src/routes/s.$storyId.tsx` → `src/routes/s.$storyId.index.tsx` and update the route id to `createFileRoute("/s/$storyId/")` (TanStack matches the new filename).
2. No layout file is needed — `/s/$storyId` and `/s/$storyId/read` become independent siblings, each rendering its own full page.
3. `routeTree.gen.ts` regenerates automatically.

No changes to `s.$storyId.read.tsx`, `StoryHeader`, or any link — they already point at the correct route.

## Verification

- Open `/s/symphonie-7eme` → story page renders.
- Click "read" → reader header (back button, story title, beat counter, settings gear), reader progress bar, uniform body font, font-size + theme controls visible.
- Direct refresh on `/s/symphonie-7eme/read` works.
