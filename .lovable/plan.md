# Story open behavior + welcome screen

Two related refinements: how a story opens when tapped from discovery, and a proper "front door" to the onboarding flow.

---

## 1. Stories open at the decision point (reader-first)

Today, tapping a story card lands on `/s/$storyId` — the live composer/voting view. That's the right place for active contributors but the wrong place for a first-time reader. New behavior:

**Default landing = reader view at the live decision point.**

- Tapping a story card routes to `/s/$storyId/read` (instead of `/s/$storyId`).
- The reader auto-scrolls to the **decision point** — the boundary between the last canonized beat and the open round — and shows a soft "you're caught up" divider with two CTAs: **`jump to vote →`** (goes to `/s/$storyId#pending`) and **`read from start ↑`** (scrolls to top).
- A reader can scroll **upward** from the divider to read the story backwards through canonized beats (already works structurally; we just start scroll position at the bottom rather than the top).
- Existing `← back to live` link at the bottom stays.

**Bookmark / resume**
- Persist last-read position per story in `localStorage` under `fs_bookmark_<storyId>` = `{ branchId, ts }`.
- Update on scroll (debounced) while in reader; also set when user taps a beat.
- When the reader opens, if a bookmark exists AND it is older than the decision point AND not the latest beat, show a one-time inline banner at the top of the article:
  > "you left off at beat 7 of 12."  ·  **resume** · **start over** · **jump to live**
- "resume" scrolls to the bookmarked branch; "start over" scrolls to top and clears bookmark; "jump to live" scrolls to the decision-point divider.
- Discovery card gets a tiny "reading · 7/12" affordance under the meta row when a bookmark exists, so the user sees their in-progress stories at a glance.

**Edge cases**
- Story has no canonical beats yet (upcoming season): skip reader, route straight to `/s/$storyId` as today.
- Story is `ended`: reader opens at top (no decision point), no resume banner unless bookmark present.
- Author/owner view is unchanged — they still get the live view first via the existing in-story nav.

## 2. Welcome screen before the tour

Insert a brand-forward welcome screen as **step 00** of `IntroOverlay`. It is the first thing every new user sees, separate from the existing 5-step tour.

**Copy (exact, lowercase preserved per the app's voice — but headline shown in proper sentence case for impact):**

```
Welcome to fictionStreams.

where you can read live stories.

and you can join and decide the fate
of your favourite stories.

           [ learn how it works →  ]
           skip intro
```

- Big serif headline, generous whitespace, animated entrance per existing intro aesthetic.
- A subtle live-pulse dot near "live stories" reusing the discovery header's `bg-accent animate-pulse` motif.
- Single primary CTA `learn how it works` advances to existing `StepHook` (current step 0).
- `skip intro` dismisses and writes `fs_intro_v3 = 1` as today.
- Progress dots are **hidden** on this screen (it's the cover, not part of the numbered steps).
- The `?` button in `TopBar` re-opens the overlay starting from this welcome screen.

---

## Technical details

### Files to create
- `src/components/fs/intro/StepWelcome.tsx` — the new cover screen.

### Files to modify
- `src/components/fs/IntroOverlay.tsx`
  - Bump `TOTAL_STEPS` to 7 (welcome + 5 steps + payoff); shift indices so `step === 0` renders `StepWelcome` and existing steps shift to 1–5, payoff to 6.
  - Hide the progress bar when `step === 0` (in addition to the existing payoff hide).
  - Adjust `canAdvance` / `nextLabel` index math.
  - Keep storage key `fs_intro_v3` (no schema change needed, just an additional leading screen).

- `src/routes/index.tsx`
  - Change `<StoryCard>`'s `<Link to="/s/$storyId">` to `to="/s/$storyId/read"` for stories with `canonical.length > 0` and `status !== "upcoming"`; otherwise keep current target.
  - Same change in the `Rail` component.
  - Read `fs_bookmark_<id>` (via a small `useBookmark(storyId)` hook) and render "reading · N/M" badge when present.

- `src/routes/s.$storyId.read.tsx`
  - After `ready`, scroll to the decision-point divider by default (bottom of canonical). If a bookmark exists and differs from the latest, show resume banner instead.
  - Insert a new "decision point" divider at the end of the canonical paragraphs:
    ```
    ─── you're caught up ───
    [ jump to vote → ]   [ read from start ↑ ]
    ```
  - Add bookmark write on paragraph intersection (IntersectionObserver, debounced).
  - "jump to vote" navigates to `/s/$storyId` and scrolls to `#pending` (use a hash; `s.$storyId.tsx` already has `pendingRef`, add `id="pending"` to that section).

- `src/components/fs/TopBar.tsx`
  - No change required if `?` button already re-opens intro; just confirm.

### New hook
- `src/lib/use-bookmark.ts` — thin wrapper over `useLocalState` keyed by storyId, returns `{ bookmark, setBookmark, clear }`.

### Out of scope
- Cross-device sync of bookmarks (mock data only — localStorage is sufficient).
- Changing the live view's URL or composer behavior.
- Reworking the existing 5 tour steps.

---

## Acceptance

- Tapping any live story from discovery lands in reader view, scrolled to the decision-point divider, with a clear path to vote or read from start.
- Returning to a story you previously read shows a resume banner and a "reading · N/M" badge on the discovery card.
- New users see the welcome screen first; tapping `learn how it works` flows into the existing 5-step tour; `?` re-opens from welcome.
