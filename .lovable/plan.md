## Plan

Two changes to the Reader gate only (`src/routes/s.$storyId.read.tsx` + a small effect in `s.$storyId.index.tsx`). No backend changes.

### 1. "Pick up where you left off" as a real gate option

The gate already conditionally renders a "resume where you left off" button when a bookmark exists for the story. In your screenshot it's missing because this story has no bookmark yet (you've never scrolled past the first beat, so nothing was saved).

Changes:
- Always render the "pick up where you left off" option in the gate, in the same visual style as the other two.
  - When a bookmark exists: behave as today — `meta` shows `beat N of M`, preview shows the bookmarked beat, click resumes there.
  - When no bookmark yet: render the same card in a muted/disabled state with meta text `no saved position yet` so users see the feature exists. Click is a no-op (or falls back to "start from the beginning").
- Keep the existing "clear bookmark and start over" link only when a bookmark exists.
- Order in the gate stays: **pick up where you left off → start from the beginning → jump to the live round**.

### 2. "Jump to the live round" leaves reader → regular voting view

Today the third option scrolls inside the reader (to the divider). Change it so it navigates out of reader mode to the regular story page at the live voting section.

Changes:
- In the gate, when the user clicks "jump to the live round" / "jump to the latest beat":
  - Call `navigate({ to: "/s/$storyId", params: { storyId }, hash: "pending" })` instead of `pickGate("latest")`.
  - Remove the in-reader "scroll to divider" branch for this option (it's now an external navigation).
- In `src/routes/s.$storyId.index.tsx`, add a one-shot effect: when `window.location.hash === "#pending"` on mount, scroll `pendingRef.current` into view smoothly. This makes the hash a real deep-link target on the regular page.

### Out of scope

- The bookmarking pipeline itself (`useReaderState`, `reader_bookmarks` table, localStorage fallback) — already works as-is.
- The "start from the beginning" option — unchanged.
- Highlights, settings, in-article behavior — unchanged.
- No new CTA on the regular story page header.
