
# Reader Mode — Chunks 1 & 2

Two sequential implementation passes on `src/routes/s.$storyId.read.tsx`. Chunk 1 is pure frontend/presentation. Chunk 2 adds a small DB-backed layer for cross-device reading state.

---

## Chunk 1 — Reader settings, progress, live beat counter

Goal: make the article more comfortable to read and always tell the reader where they are.

### What the user sees
- **Reader settings popover** in the header (gear icon) with:
  - Type size: S / M / L (3 steps)
  - Measure: narrow / wide (max-width 560 / 720)
  - Theme: default / sepia / dark
  - Serif / sans toggle for body text
  - "Reduce motion" toggle (respects OS preference by default)
- **Thin top progress bar** under the sticky header, filling as you scroll through the canonical beats (not raw document scroll — uses observed beat index).
- **Live beat counter** in the header replaces the static "X beats": shows `beat 14 / 32 · ~3 min left` based on current visible beat and remaining word count.
- **Improved chapter rhythm**: drop-cap only on the very first beat of the story (not after gate re-mounts), proper scene-break glyph for high-weight transitions.
- **Reader shortcut wiring**: `r` now actually toggles the settings panel (it's already advertised in `KeymapOverlay` but does nothing today). Add `+` / `-` for type size.
- **Reduced motion**: all fade/slide animations gated on the toggle + `prefers-reduced-motion`.

### Technical details
- New file `src/lib/use-reader-prefs.ts` — small hook around `useLocalState` storing `{ size, measure, theme, family, reduceMotion }` under `fs_reader_prefs`. Pure client, no backend.
- New file `src/components/fs/ReaderSettings.tsx` — popover triggered from the reader header.
- New file `src/components/fs/ReaderProgress.tsx` — thin bar + counter; receives `currentBeatIndex`, `totalBeats`, `remainingWords` from the route.
- In `s.$storyId.read.tsx`:
  - Track `currentBeatIndex` via the existing IntersectionObserver (already computes `lastSet`), lifted into state.
  - Compute `remainingWords` from `canonical.slice(currentBeatIndex).map(b => b.text)` once per change; estimate at 230 wpm.
  - Apply prefs as inline CSS variables on `<article>` (font-size, max-width, font-family) and a `data-theme` attribute consumed by a small CSS block in `src/styles.css` for sepia.
  - Move the drop-cap to only apply when `pIdx === 0 && gateChoice !== 'resume'` so it doesn't appear on resumed mid-story reads.
- Extend `useShortcuts` registration in the route to include `r`, `+`, `-`.
- Sepia theme tokens added to `src/styles.css` as a `[data-reader-theme="sepia"]` scope (does not touch global `--background`).

### Files touched
- new: `src/lib/use-reader-prefs.ts`
- new: `src/components/fs/ReaderSettings.tsx`
- new: `src/components/fs/ReaderProgress.tsx`
- edit: `src/routes/s.$storyId.read.tsx`
- edit: `src/styles.css` (sepia scope only)
- edit: `src/components/fs/KeymapOverlay.tsx` (add `+`/`-` rows)

---

## Chunk 2 — DB-backed bookmarks, highlights, shareable beat links

Goal: reading state follows the user across devices, and any beat can be shared as a deep link with a copy button.

### What the user sees
- Bookmarks now persist server-side when signed in (falls back to localStorage when signed out, then migrates on first sign-in).
- Selecting text in a beat shows a small floating action bar: **Highlight** · **Copy link** · **Note** (note is optional plain-text).
- Highlights render with a soft accent background and persist; clicking one re-opens the action bar with Remove.
- Each beat has a **"link to this beat"** icon that appears on hover (desktop) / long-press (mobile) and copies `…/s/:storyId/read?beat=:branchId` to the clipboard with a toast.
- The existing `?beat=` deep link already scrolls; we just expose it.
- "Resume" in the gate now reflects server bookmark when available.

### Database
New migration adds two tables, both RLS-scoped to `auth.uid()`:

```text
reader_bookmarks
  user_id uuid (fk auth.users, cascade)
  story_id text
  branch_id text
  updated_at timestamptz
  primary key (user_id, story_id)

reader_highlights
  id uuid pk
  user_id uuid (fk auth.users, cascade)
  story_id text
  branch_id text
  selected_text text  -- exact substring within the beat
  start_offset int    -- char offset within branch text
  end_offset int
  note text null
  created_at timestamptz
```

Standard GRANTs (`authenticated` full CRUD, `service_role` all), RLS policies `user_id = auth.uid()` for select/insert/update/delete on both. Index on `(user_id, story_id)` for highlights.

### Server functions
New `src/lib/reader.functions.ts` (client-safe) + `src/lib/reader.server.ts`:
- `getReaderStateFn({ storyId })` → `{ bookmark: { branchId, updatedAt } | null, highlights: Highlight[] }`. Uses `requireSupabaseAuth`.
- `setBookmarkFn({ storyId, branchId })` → upserts.
- `clearBookmarkFn({ storyId })` → deletes.
- `addHighlightFn({ storyId, branchId, selectedText, startOffset, endOffset, note? })` → returns inserted row.
- `removeHighlightFn({ id })`.
- `updateHighlightNoteFn({ id, note })`.

All protected. Called from components via `useServerFn` + TanStack Query (not from the public route's loader, so SSR/prerender stays safe).

### Client integration
- Replace the localStorage-only `useBookmark` with a new hook `useReaderState(storyId)` that:
  - On mount (and on auth change), if signed in, calls `getReaderStateFn` via `useQuery`.
  - If signed out, reads/writes `fs_bookmark_${storyId}` exactly like today.
  - On first sign-in with a local bookmark and no server bookmark, calls `setBookmarkFn` once to migrate, then clears local.
  - Returns `{ bookmark, setBookmark, clear, highlights, addHighlight, removeHighlight, updateHighlightNote }` with optimistic updates and rollback on error.
- New `src/components/fs/BeatSelectionBar.tsx`: shows on `selectionchange` when the selection is fully inside a single beat span; computes char offsets from the beat's plain text. Three actions: highlight, copy link, add note.
- Render highlights by wrapping the selected substring in a `<mark>` inside the beat span at render time.
- "Link to this beat" hover button on each beat (uses `navigator.clipboard.writeText` with the absolute URL + `?beat=`).

### Files touched
- new: migration adding `reader_bookmarks` and `reader_highlights` with RLS + GRANTs
- new: `src/lib/reader.functions.ts`
- new: `src/lib/reader.server.ts`
- new: `src/lib/use-reader-state.ts`
- new: `src/components/fs/BeatSelectionBar.tsx`
- edit: `src/routes/s.$storyId.read.tsx` (swap `useBookmark`, render highlights, mount selection bar, add per-beat copy-link button)
- edit: `src/lib/use-bookmark.ts` — keep for signed-out fallback, called from the new hook (no public API breakage)

### Safety checks
- All new serverFns use `requireSupabaseAuth`; none are called from a loader on this public route.
- `attachSupabaseAuth` is already registered in `src/start.ts` (verified during earlier work) — re-confirm before shipping.
- Selection offsets are recomputed against the live beat text on render, so highlights tolerate exact-text changes only; if a beat's text changes (rare for canonical), highlight is hidden instead of misaligned.

---

## Sequencing
Ship chunk 1 first (no DB, low risk), then chunk 2 (migration → serverFns → UI swap). Each chunk is independently verifiable in the preview.

Say **"go"** to start with chunk 1, or **"go chunk 2"** to skip ahead.
