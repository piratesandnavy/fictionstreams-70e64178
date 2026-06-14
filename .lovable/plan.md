# Merge reader gate into reader view; default story view to voting

## Goal

Two screens collapse into a single, elegant reader. The story view becomes the entry point and defaults to the voting section. The open-book icon takes the user into the reader at their exact last position.

## Changes

### 1. Reader view (`src/routes/s.$storyId.read.tsx`) — remove the gate, add a header

- Delete the entire `showGate` block (the cover/title card with "pick up where you left off / start from the beginning / jump to the vote / clear bookmark / share" buttons) and the `GateChoice` state machine (`gateChoice`, `pickGate`, `setGateChoice`).
- Render the article unconditionally once `ready` is true; remove the dependency of `useEffect`s and `inArticle` on `gateChoice`.
- Initial scroll behavior on mount (single effect, runs once when `ready`):
  - If `?beat=` deep link → scroll that beat into view (existing logic, keep).
  - Else if `bookmark` exists and is not the last beat → scroll to bookmark.
  - Else → start at top.
- Add an elegant in-article header above the first beat (same `measurePx` column, no full-bleed):
  - Cover image, 16/9 rounded, subtle ring.
  - Serif lowercase title, tagline beneath, small meta line (`N authors · N beats · ~N min`).
  - "Start from beginning" affordance only shown if the user has a bookmark and is being auto-resumed — a quiet text link "or read from the start ↑" below the meta line that calls `clear()` and scrolls to top.
- Keep the drop-cap on the first paragraph only when reading from top (no bookmark).
- Remove the now-unused gate-only imports/components (`GateButton`, `RotateCcw` if unused, etc.). Keep `Share2` only if still referenced.

### 2. Story view (`src/routes/s.$storyId.index.tsx`) — default scroll lands on voting

- On first mount, when there is no `#pending` hash and no `?beat=` filter, auto-scroll the page to the `pendingRef` voting section after layout. Use the same try-window pattern already used for `#pending` (60/200/500 ms). Use `block: "start"`, no smooth-animation on the first attempt so it feels like the natural landing, then smooth on retries if needed (or just `auto` consistently).
- Story header (cover, title, tagline, contributors, read/jump buttons) remains rendered above; the user can scroll up to see it. This preserves the "image and title" screen content — it's now the top of the same page rather than a separate gate.
- Don't auto-scroll when the user arrives via an in-page intent: skip the auto-scroll if `window.location.hash` is non-empty or `beat` search param is set, or if the user navigated back via browser history (detect via `performance.getEntriesByType('navigation')[0].type !== 'reload' && history.state` — simplest: just check hash + beat).

### 3. Open-book icon (`src/components/fs/TopBar.tsx`) — open reader at last position

- The `readHref` Link to `/s/$storyId/read` should pass `search={{ beat: bookmark?.branchId }}` when a bookmark exists, so the reader scrolls to the user's last beat.
- Read the bookmark via `useReaderState(storyId)` inside `TopBar` (only when `readHref` is set and `storyId` is present). Falls back gracefully to no search param when there is no bookmark.

### 4. Other entry points

- `StoryHeader.tsx` "read" button: also pass `search={{ beat: bookmark?.branchId }}` so the in-page read button behaves the same as the top-bar icon.
- No changes to `/search` or profile links — they already point to `/s/:id` or `/s/:id/read` correctly.

## Out of scope

- Reader settings, highlights, selection bar, next-story card — unchanged.
- Voting/composer UI on the story page — unchanged.
- Mobile vs desktop layouts — same shell, no structural changes.

## Files touched

- `src/routes/s.$storyId.read.tsx` — remove gate, add inline header, simplify lifecycle.
- `src/routes/s.$storyId.index.tsx` — auto-scroll to `pendingRef` on first mount.
- `src/components/fs/TopBar.tsx` — pass `beat` search to reader link.
- `src/components/fs/StoryHeader.tsx` — pass `beat` search to reader link.
