# bugfix + author economy

## 1. fix countdown hydration mismatch (small, do first)

**root cause:** `useCountdown` initializes `now = target` on the server so every pill SSRs as "closed". on the client, `Date.now()` returns the real time and the pill rerenders to "2h 23m" — react flags it as a hydration mismatch and discards the subtree. visible everywhere `CountdownPill` is used: story header, season switcher, discovery cards.

**fix:** in `useCountdown`, track a `hydrated` flag (false on SSR + first render, true after `useEffect`). return a stable `{ phase: "pending", label: "—" }` until hydrated. `CountdownPill` renders a neutral chip ("—" / "·") for the `pending` phase that matches the chip shape so layout doesn't jump. no use of `typeof window` during render.

## 2. author economy

three coordinated surfaces, all mock data, all powered by one shared ledger module.

### a) ledger module (`src/lib/use-wallet.ts` + extend `mock-wallet.ts`)

- replace static `walletBalance / staked / earned / history` exports with a `useWallet()` hook backed by `useLocalState`.
- ledger entry shape: `{ id, storyId, branchId, beatText, amount, status: "active" | "won" | "lost" | "earned", at: iso }`.
- derived selectors: `balance`, `pending` (sum of active), `lifetimeEarned`, `winRate`, `positionFor(storyId)`.
- actions: `stake({storyId, branchId, amount, beatText})`, `unstake(id)` (within 8s undo window — reuses existing pattern), `settleRound(storyId, winnerBranchId)` (marks winners earned, losers lost, called by `advanceRound`).
- seeded with current mock rows so existing wallet drawer doesn't go empty.

wire `PendingProposal` (existing staking UI) and `advanceRound` (in `s.$storyId.tsx`) to call into the ledger instead of just local state.

### b) wallet drawer upgrades (`WalletDrawer.tsx`)

- add a fourth "summary" block at the top: balance, pending stakes count, lifetime earned, win rate %. one row, no extra tab.
- staked tab shows live `closesAt` on each active row via `CountdownPill variant="chip"` so the user sees their exposure decay.
- earned/lost rows link to the story (`Link to="/s/$storyId"`) so the drawer becomes navigational, not just a log.
- empty states per tab ("no active stakes — back a proposal to start") with a single CTA.

### c) "your position" card on story page (`src/components/fs/YourPosition.tsx`)

- new card rendered above pending proposals in `s.$storyId.tsx`.
- if user has no position: compact prompt — "you haven't staked this round. pick a proposal below."
- if user has position(s): list each active stake with branch text preview, amount, live progress bar (their stake / total stake on that proposal), and a projected payout estimate (`amount * (totalRoundStake / proposalStake)` style — fake formula, label as "est.").
- only renders when signed in; signed-out shows nothing (sign-in nudge already exists elsewhere).

### d) season leaderboard (`src/components/fs/Leaderboard.tsx`)

- small sheet/drawer opened from a new "leaderboard" link in `TopBar` (next to notifications bell) or in `SeasonSwitcher`.
- ranks contributors by `earned` from the existing `contributors` mock, top 10.
- each row: rank, avatar, handle (links to profile), earned ★, win rate %, delta arrow (mock).
- "you" row pinned at bottom if signed in, with rank.

## technical details

- new files: `src/lib/use-wallet.ts`, `src/components/fs/YourPosition.tsx`, `src/components/fs/Leaderboard.tsx`.
- edited: `src/lib/use-countdown.ts` (pending phase), `src/components/fs/CountdownPill.tsx` (pending render), `src/lib/mock-wallet.ts` (seed-only, exports become hook-based), `src/components/fs/WalletDrawer.tsx` (summary + nav links + countdowns), `src/components/fs/PendingProposal.tsx` (call ledger on stake), `src/routes/s.$storyId.tsx` (mount `YourPosition`, settle ledger on `advanceRound`), `src/components/fs/TopBar.tsx` (leaderboard entry).
- persistence: ledger persists to `localStorage` under `fs_wallet_v1` via existing `useLocalState`. SSR-safe (no module-scope `window` reads — initial value is the seeded array, replaced after hydration).
- no new dependencies. no backend.

## out of scope

- real payouts, real currency, real wallets.
- cross-story leaderboards (season-only).
- ledger reconciliation across browsers (it's local-only mock).
- editing the existing intro overlay / onboarding (separate next-up).
