# Read mode polish + author tools consolidation

Three small UI changes — no business-logic changes.

## 1. Reader: drop the "train" stitching beats together

Today the reader walks `paragraphs` (beats grouped until the next `weight === "high"`) and renders every beat in a group as inline `<span>`s inside the same `<p>`, joined by spaces. That's the "train" — multiple beats glued into one running paragraph.

Change: **render every beat as its own paragraph.** Each canonical beat becomes its own `<p>` (own `data-bid`, own ref, own click target, own copy-link affordance). The grouping/`paragraphs` memo and the `· · ·` weight-divider between high-weight groups go away.

- Drop-cap on the very first beat is preserved when `gateChoice === "start"`.
- `paragraphRefs` (used by `j`/`k` shortcut to jump chapters) is repurposed to one ref per beat; `jumpTo(activeChapter ± 1)` then advances one beat at a time, which matches the new "one beat = one paragraph" model.
- Intersection observer + bookmark logic is unchanged (it already keys on per-beat `data-bid`).

## 2. Reader gate: icon swap + add story stats

In the gate panel at the top of `/s/$storyId/read`:

- **Icon swap on the three gate buttons:**
  - "pick up where you left off" → `BookOpen` (currently `Play`)
  - "start from the beginning" → `ArrowUp` (currently `BookOpen`)
  - "jump to the latest beat" stays on `ArrowDown`.
- **Add story stats.** Render a single compact stats row **below the cover/title block, above the gate buttons** (Davinci's pick — keeps the cover composition clean and lets the stats frame the reading choices). Row contents, dot-separated, lowercase, small muted text:
  `{contributors} authors · {seasonsCount} season(s) · {canonical.length} beats · {stakes} ★`

No new server data — all fields already exist on the `Story` type.

## 3. Author tools (story page): add archive + change cover

The fixed-position `AuthorTools` popover on `/s/$storyId` currently only exposes round-level actions (close round, mark canon, pin beat). Story-level actions (archive, change cover) exist but only on `/u/$handle`. Add them here too so authors have one consolidated entry point on the story page.

New items in the popover, in a second section separated by a divider, under the existing round-level tools:

- **change cover** — opens the existing `CoverPickerDialog`, wired to `updateStoryCoverFn` (same mutation + cache invalidation as `/u/$handle`).
- **archive story** / **unarchive story** — calls existing `archiveStoryFn`. When archiving, the server already blocks if pending stakes exist; surface that error via toast. Label flips based on `story.archived`.

### Technical details

- `AuthorTools` gains new props: `storyId`, `storyTitle`, `storyTagline`, `currentCover`, `archived: boolean`. The component owns the `CoverPickerDialog` open state and the two mutations (`updateStoryCoverFn`, `archiveStoryFn`), invalidating `["story", storyId]` and `["author", ...]` query keys on success.
- `src/routes/s.$storyId.index.tsx` passes the new props at the existing `<AuthorTools …/>` call site. `visible` already gates on author identity, so no extra auth check.
- No changes to `/u/$handle` — the dashboard entry points stay, this just mirrors them on the story page.

## Out of scope

- Changing how beats are authored or stored.
- Reordering or restyling the existing round-level author tools.
- Any change to the dashboard (`/u/$handle`) author menu.
