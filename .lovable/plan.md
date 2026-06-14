# Pending Branches → Swipeable Carousel

## Goal
Replace the vertical stack of `PendingProposal` cards on mobile with a horizontal swipe carousel. Add dot indicators above the cards to signal multiple branches. Reduce excessive bottom padding on the story page.

## Scope
Mobile-only change inside the pending section of `src/routes/s.$storyId.index.tsx`. Desktop rail (right-side "pending branches" list) stays as-is. Card visuals (`PendingProposal`) are unchanged — only their container layout changes.

## Changes

### 1. New component: `src/components/fs/PendingBranchesCarousel.tsx`
- Native scroll-snap horizontal carousel (no extra dep):
  - `flex overflow-x-auto snap-x snap-mandatory scroll-smooth -mx-6 px-6 gap-3 no-scrollbar`
  - Each slide: `snap-center shrink-0 w-[88%]` wrapping one `<PendingProposal />`
- Dot indicators row above the track:
  - One dot per proposal, active dot wider/darker (`bg-foreground/70`), inactive `bg-foreground/20`
  - Active index tracked via `IntersectionObserver` on slide elements (threshold 0.6) — no scroll-position math, robust on iOS/Android webviews
  - Dots hidden when proposals.length ≤ 1
- A11y: `role="region" aria-roledescription="carousel"`, each slide `role="group" aria-label="branch N of M"`. Dots are buttons that `scrollIntoView({behavior:'smooth', inline:'center'})` the target slide.
- Add a tiny `.no-scrollbar` utility to `src/styles.css` (`::-webkit-scrollbar{display:none}` + `scrollbar-width:none`).

### 2. `src/routes/s.$storyId.index.tsx`
- Replace the `filteredProposals.map(... <PendingProposal/>)` block with `<PendingBranchesCarousel proposals={filteredProposals} storyId={story.id} closesAt={story.closesAt} closed={roundClosed} talliesByBranch={talliesByBranch} totalStakeAll={totalStakeAll} />` on mobile (`lg:hidden` wrapper). Keep the existing vertical mapping under `hidden lg:block` so desktop center column behavior is preserved.
- Empty state message stays unchanged (shown when `filteredProposals.length === 0`).
- Reduce main bottom padding: `pb-48` → `pb-16` on the `<main>` (the floating `AuthorTools` pill is fixed and doesn't need 12rem of runway; 4rem clears it).

## Out of scope
- No changes to `PendingProposal` card internals, staking, or tallies logic.
- No changes to desktop right-rail "pending branches" list.
- No new dependency (no embla/swiper).

## Verification
- Mobile (390px): swipe between cards, dot updates as the centered card changes, tapping a dot scrolls to that card. Single proposal → no dots, single full-width card. Bottom whitespace under last card is tight (~64px) but `AuthorTools` pill still fully visible and not overlapping.
- Desktop (≥1024px): rail and center column look identical to before.
