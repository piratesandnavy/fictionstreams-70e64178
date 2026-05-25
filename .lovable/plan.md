
## Scope

Six additions on top of the existing parchment prototype. All mock data, no backend. Lowercase, Instrument Serif + Inter, existing tokens only.

---

## 1. Branch tree ("what if" view)

Tap any `CanonicalBranch` → expand inline below it with 2–3 losing alternates from that beat: smaller text (`text-sm`), `opacity-60`, faint left rule, vote % + author. A hairline "chosen" marker on the canonical line. Chevron rotates on open.

- Data: extend `Branch` with `alternates: { id, text, author, votePct }[]`. Populate for c1–c4.
- Component: add `expanded` state in `CanonicalBranch`; render `<BranchAlternates />` subcomponent.
- Motion: height auto-grow + fade (Tailwind `data-[state=open]`).

## 2. Proposal → canonical transition

Each `PendingProposal` gets a thin quorum bar (% of needed votes) and a countdown chip (`closes in 2h 14m`, `tabular-nums`). A mock "advance time" dev button in `TopBar` (only visible in prototype) closes the round:

- Winner animates upward and merges into the canonical stack as a new low-weight branch.
- Losers fade and drop into the parent canonical's alternates list (feature #1).
- Composer's "replying to:" updates to the new tail.

State lives in `src/routes/index.tsx` (already holds proposals). Add `canonical` to state too so we can mutate.

## 3. Author profile sheet

Make every `@handle` a button → opens Radix `Sheet` from bottom (mobile) / right (desktop).

- Header: colored circle (reuse `contributors` hue), `@handle`, one-line bio, `back` toggle button.
- Stats row: branches accepted · stakes earned · win rate.
- List: their last 4 accepted branches (mini cards, tap to scroll to it in feed).
- Component: `src/components/fs/AuthorSheet.tsx` + `AuthorLink.tsx` wrapper.
- Data: extend `contributors` with `bio`, `accepted`, `earned`, `winRate`.

## 4. Wallet drawer

Tap `1,240 ★` pill → Radix `Drawer` from bottom.

- Header: balance + tiny sparkline (pure CSS, fake).
- Tabs: `staked` (active votes), `earned` (returns), `history` (chronological).
- Each row: branch preview text (1 line, truncate), amount, status pill.
- Component: `src/components/fs/WalletDrawer.tsx`. Mock data in `src/lib/mock-wallet.ts`.

## 5. First-time onboarding

First load (gated by `localStorage.fs_seen_intro`): a soft parchment overlay with 3 stacked cards, swipe/tap to advance.

- card 1: "every line is written by a reader. like @mira."
- card 2: "stake ★ on what happens next. winners shape canon."
- card 3: "this is season 01. it ends when the story does."
- Final tap dismisses + sets flag. Skip link top-right.
- Component: `src/components/fs/IntroOverlay.tsx`.

## 6. Season 02 upcoming teaser

When user selects `s02` in `SeasonSwitcher`, the main feed swaps to a `SeasonUpcoming` view instead of canonical/proposals:

- Hero: season number + title (Instrument Serif xl), prompt paragraph, countdown to open (`opens in 6d 04h`).
- Section: "opening line submissions" — list of 5 mock first lines with votes, same `PendingProposal` styling but flagged `pre-launch`.
- CTA: ghost button `submit an opening line` (opens composer with locked beat tag `#opening`).
- Component: `src/components/fs/SeasonUpcoming.tsx`. Add `activeSeasonId` state lifted from `SeasonSwitcher` to `index.tsx` (via a small `SeasonContext` or prop drill).

---

## Shared/infra changes

- `src/lib/mock-story.ts`: extend `Branch` (alternates), `contributors` (bio/stats); add `opening` submissions for s02.
- `src/lib/mock-wallet.ts`: new file for wallet rows.
- `src/routes/index.tsx`: lift `activeSeasonId`, `canonical`, `proposals` state; conditionally render `SeasonUpcoming` vs main feed; mount `IntroOverlay`, `AuthorSheet`, `WalletDrawer` providers.
- Light context (`FsUiContext`) for opening author sheet / wallet drawer from any component without prop drilling.

## Order of build (single pass)

1. Data extensions in `mock-story.ts` + `mock-wallet.ts`.
2. `FsUiContext` + lift state in `index.tsx`.
3. Feature 1 (branch tree) — touches `CanonicalBranch`.
4. Feature 2 (vote close) — touches `PendingProposal`, `TopBar`, `index.tsx`.
5. Feature 3 (author sheet) + `AuthorLink` wrapper applied everywhere `@handle` appears.
6. Feature 4 (wallet drawer) — wire to TopBar pill.
7. Feature 6 (season 02 teaser) — wire to `SeasonSwitcher` selection.
8. Feature 5 (intro overlay) — last, so it sits cleanly on top.

## Out of scope

- Real routing per season, persistence beyond `localStorage` intro flag, real auth, real voting math, server functions. Pure UI prototype.
