## Season switcher dropdown

Click the "season 01: the neon drift" label in `TopBar` to open a dropdown anchored under it. Inside: a scrollable list of all seasons, and at the bottom a Netflix-style title card for the currently-focused story.

### Data (mock)
Extend `src/lib/mock-story.ts`:
- `Season = { id, number, title, status: "live" | "ended" | "upcoming", contributors, branches, stakesTotal }`
- `Story = { title, tagline, thumbnail, seasonsCount, totalStakes, totalContributors, bookmarked }`
- Export `seasons: Season[]` (5–6 entries incl. current `s01`) and `story` constant.

### Components
- `src/components/fs/SeasonSwitcher.tsx` — Radix `Popover` (already in project).
  - Trigger: existing pulsing-dot + label (lowercase chevron hint on the right).
  - Content (width ~360px, parchment surface, soft ring, subtle shadow):
    - Header micro-label: `seasons` (11px, foreground/40).
    - Scrollable list of `SeasonRow`:
      - Left: `s0X` mono index + title (Instrument Serif, lowercase).
      - Right: status pill (`live` = pulsing accent dot, `ended` = muted, `upcoming` = dashed) + tiny stats (contributors · stakes).
      - Current season row highlighted with `bg-foreground/[0.03]` and `★` marker.
      - Click → close popover + (mock) update active season label.
    - Soft divider that "merges" into the title card (gradient fade, no hard line).
    - `StoryTitleCard` at the bottom:
      - Thumbnail image (rounded, aspect-video) using existing `imagegen` asset OR a placeholder gradient block.
      - Title (Instrument Serif, lowercase), 1-line tagline.
      - Stats row: `6 seasons · 24.8k ★ · 412 authors` (tabular nums, foreground/50).
      - Actions row: `bookmark` ghost button (Lucide `Bookmark` / `BookmarkCheck` toggle, local state) + `read from start` link styled as text button.
- Update `src/components/fs/TopBar.tsx` to render `<SeasonSwitcher />` in place of the static label block. Keep wallet pill untouched.

### Interaction
- Popover open/close with smooth fade + 4px translate (Tailwind `data-[state=open]:animate-in`).
- Selecting a season: local `useState` for `activeSeasonId`, update the trigger label text to selected season; in this mockup it doesn't reroute (single-route prototype).
- Bookmark toggle: local state, swaps icon and shows a subtle accent fill.

### Styling
- Reuse semantic tokens: `bg-background`, `text-foreground`, `text-accent`, rings via `ring-foreground/5`.
- No new colors; keep the soft parchment minimal language. Lowercase everywhere.

### Out of scope
- Real routing per season, persistence, real bookmarks, season detail pages.
