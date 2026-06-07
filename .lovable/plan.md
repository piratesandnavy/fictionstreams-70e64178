
# Make-and-Vote MVP — what's missing to test-drive

Right now the app *looks* end-to-end, but the two flows you want testers to exercise — **starting a story** and **voting on the next beat** — still run on mock/local data. Three focused chunks close the gap. Each one is independently shippable and verifiable in the preview.

---

## Chunk A — Story creation goes to the database (highest priority)

**Problem.** `src/routes/create.tsx` calls `saveUserStory()`, which writes to `localStorage`. New stories don't appear for other users, don't survive a different browser, and can't be opened by the canonical `getStoryFn` (which reads from the `stories` table). Testers can't share a story they made.

**Build.**
- New serverFn `createStoryFn` in `src/lib/story.functions.ts` (`requireSupabaseAuth`): validates input with Zod, inserts into `stories` (author_id = userId, status `new`, slug-checked id with collision suffix), then inserts the opening beat into `branches` (is_canon=true, ord=1, weight=high), and an `s01` row into `seasons`.
- `create.tsx` swaps `saveUserStory` for `useServerFn(createStoryFn)` + `useMutation`, invalidates `["stories"]`, then navigates to `/s/$storyId`.
- Drop the `saveUserStory` shim and the localStorage merge logic in `stories.server.ts`/`mock-stories.ts` (or keep behind a `if (import.meta.env.DEV)` toggle if you want to preserve seed mocks for now).
- Handle the "no handle yet" case: if `profiles.handle` is null, route through the existing handle-prompt sheet before the insert (the DB has a `validate_handle` trigger that will throw otherwise).

**Acceptance.** Sign in on two browsers → user A creates a story → it appears in user B's discovery feed and `/s/:id` loads with the opening beat as canon.

---

## Chunk B — Voting actually counts

**Problem.** `branches.vote_pct` is a static column written at insert time. `PendingProposal` shows it as a local `useState` that only animates the bar after a stake. Author "settle round" picks the highest `vote_pct`, which is meaningless. Testers stake but nothing changes.

**Build.**
- New serverFn `getProposalTalliesFn({ storyId })` (public — uses `supabaseAdmin` with explicit column projection): sums `stakes.amount` grouped by `branch_id` where `status='pending'` and `story_id=…`, returns `{ branchId, totalStake, stakerCount }[]`.
- Wire it into the `s.$storyId` route via TanStack Query alongside the existing story query; recompute `votePct` client-side as `branchTotal / sumOfAllProposalTotals` (fallback to 1/N when no stakes yet).
- After `placeStakeFn` / `cancelStakeFn` succeed, `invalidateQueries(["proposalTallies", storyId])` so the bars move for everyone on next poll (add a 10s `refetchInterval` for live feel; cheap, no realtime needed yet).
- Update `markCanonFn` to pick the winner by *server-computed* total stake (currently it trusts the caller's `winnerBranchId`; keep the param but verify it matches the top branch unless the author explicitly overrides). Actually simpler: add an `autoPick` mode where the server picks the top-staked branch.
- Optional small touch: contributor and stake counts on `StoryHeader` derive from the same tallies + a distinct-author count.

**Acceptance.** Two testers stake on different proposals → both see the bar shift within ~10s → author settles → top-staked branch becomes canon → winners' `wallet_balances.available` goes up (the existing `apply_stake_to_wallet` trigger already handles this).

---

## Chunk C — Round close + notifications close the loop

**Problem.** Rounds only "close" when the author manually clicks settle. `closesAt` is decorative. Testers won't see the satisfying "round settled → here's canon → here's your payout" moment unless someone happens to be the author and active.

**Build.**
- Add a server route `src/routes/api/public/cron/settle-rounds.ts` that:
  - Selects stories where `closes_at < now()` and have ≥1 pending proposal,
  - Picks the top-staked branch (reuses the helper from Chunk B),
  - Runs the same canon flip + stake settlement logic as `markCanonFn`,
  - Inserts `notifications` rows for each staker (`round_settled` for winners, `round_lost` for losers) and the author.
- Protect it with a `CRON_SECRET` header check (new secret).
- Wire pg_cron to hit `https://project--{id}.lovable.app/api/public/cron/settle-rounds` every minute. (One-time SQL; I'll generate it.)
- Frontend: the existing `NotificationsBell` already renders these — just make sure `round_lost` has a copy variant. The countdown pill on `s.$storyId` already exists; flip it to "settling…" once `closesAt` passes.

**Acceptance.** Set a story to a 2-min cadence → walk away → come back to a settled round, a new canon beat, and a notification with your win/loss.

---

## What I'm intentionally *not* doing yet

- Realtime subscriptions for proposal tallies (poll-every-10s is fine for a test drive).
- Moderation / report flow (testers are trusted).
- Push/email notifications (in-app bell is enough).
- Story cover image upload (the gradient covers ship today).
- Mobile-specific composer polish.

These are all worth doing after testers tell us what hurts.

---

## Sequencing

Ship **A** first (unblocks "I made a story and shared the link"), then **B** (unblocks "my vote moved the bar and changed canon"), then **C** (unblocks "the round closed itself and I got paid"). Each chunk is ~1 turn of work and independently testable.

Say **"go a"**, **"go b"**, or **"go a+b"** (recommended first pass). I'll skip C until you confirm A/B feel right.
