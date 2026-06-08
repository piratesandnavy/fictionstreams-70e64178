# Desktop layout: stop wasting screen real estate

The app is mobile-first — every route caps content at a single 480–640px column centered on the page. On desktop (≥1024px) that leaves huge empty margins. The plan keeps the existing reading column as the anchor (it's load-bearing for typography, beat pacing, intro overlay, sheets) and fills the rails with content that's already in the app but currently buried behind taps, sheets, or extra routes.

## Approach

Introduce a single shared desktop shell — a 3-column CSS grid that activates at `lg:` (1024px+):

```text
┌──────────┬─────────────────┬──────────┐
│  left    │  center column  │  right   │
│  rail    │  (existing 480– │  rail    │
│  ~280px  │  640px)         │  ~320px  │
└──────────┴─────────────────┴──────────┘
```

Below `lg`, rails collapse and the page renders exactly as today — no mobile regressions.

The shell lives in a new `src/components/fs/DesktopShell.tsx` that takes `left`, `center`, `right` slots. Each route opts in by wrapping its current `<main>` in the shell and passing rail content. The center slot keeps its existing `max-w-[…] mx-auto` so the reading measure never changes.

## Per-route rails

**/ (discovery — `src/routes/index.tsx`)**
- Left rail: persistent genre filter chips + "your backed authors" list (currently only reachable via profile). Sticky.
- Right rail: live leaderboard preview (top 5 from `Leaderboard.tsx`) + "rounds closing soon" (countdown list across all stories) — both already computed, just surfaced.

**/s/$storyId (story — `src/routes/s.$storyId.index.tsx`)**
- Left rail: season switcher expanded as a vertical timeline (today it's a dropdown in `TopBar`) + story metadata (genre, cadence, contributors count).
- Right rail: `ContributorsRail`, `YourPosition`, and a condensed "pending branches at a glance" mini-list. These components exist; today they stack inline in the single column.

**/s/$storyId/read (reader — `src/routes/s.$storyId.read.tsx`)**
- Left rail: chapter/season jump list + `ReaderProgress` pinned.
- Right rail: `ReaderSettings` panel pinned open (today it's a sheet) + author card for the currently-revealed beat.

**/u/$handle (profile)**
- Left rail: `Sigil` + follow stats sticky.
- Right rail: `Conviction` / `Estate` / `Voice` panels side-by-side instead of stacked.

**/search**
- Left rail: filter facets (genre, status, cadence).
- Right rail: trending searches / recent.

**/create**
- Left rail: vertical step map (replaces the top step pills on desktop).
- Right rail: live cover + ready-to-open summary always visible while editing steps 1 and 3.

## What stays untouched

- `TopBar`, sheets (`AuthorSheet`, `WalletDrawer`, `SignInDialog`), `IntroOverlay`, `KeymapOverlay` — these are overlays and don't need desktop reshuffling.
- The center column's max-width and typography. Reading measure is sacred.
- Mobile (<1024px) renders identically to today.

## Rollout order

1. Build `DesktopShell` + apply to `/` (discovery) as the proof.
2. Apply to `/s/$storyId` (story page — highest-value real estate).
3. Reader, profile, search, create in subsequent passes.

## Out of scope

- Desktop-only features (multi-pane reader, hover previews, drag-to-stake). Pure layout reuse first.
- Changing component internals beyond what's needed to render in a rail (e.g. removing a sticky bottom bar in favor of inline).
- Tablet (768–1023px) — keeps mobile layout for now; rails activate only at `lg:`.

Want me to start with discovery + story page, or roll it out everywhere in one pass?
