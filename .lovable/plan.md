
# Chunk D — Realtime + Chunk E — Settlement e2e

Realtime migration is already applied (`branches`, `stakes`, `notifications` are now in `supabase_realtime` with `REPLICA IDENTITY FULL`). Below is the code I'll write the moment you approve build mode.

## D1 — New hook `src/lib/use-realtime-story.ts`

Subscribes to `branches` and `stakes` changes filtered by `story_id`, invalidates `["story", id]` and `["proposalTallies", id]`. Cleans up on unmount.

## D2 — Wire into `src/routes/s.$storyId.tsx`

One import + one call inside `StoryRoute`:
```tsx
useRealtimeStory(storyId);
```
That's it — existing queries refetch and the canon paragraph, proposal bars, and "settling" pill all update without a refresh.

## D3 — Realtime wallet in `src/lib/use-wallet.ts`

Add a `useEffect` that, when `user` exists, opens `wallet:${user.id}` and listens for `UPDATE` events on `stakes` filtered by `user_id=eq.${user.id}`. On any event, invalidate `["wallet"]`. The DB trigger `apply_stake_to_wallet` already moves balances on `pending → won/lost`, so the UI just needs the refetch.

## D4 — Realtime notifications in `src/components/fs/FsUiContext.tsx`

Inside the existing user-load effect, after `loadProfile`, open `notif:${userId}` listening for `INSERT` on `notifications` filtered by `user_id=eq.${userId}`. On insert, call `fetchSocial()` and `setNotifs(mapSocial(...))`. The bell dot lights immediately.

## E1 — Script `scripts/e2e-settle-round.ts`

Standalone Bun script. Requires `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in env (already in project secrets). Steps:

1. Create three throwaway auth users via `auth.admin.createUser` (author A, stakers S1, S2). Set their `profiles.handle`.
2. Seed `wallet_balances.available = 1000` for S1 and S2.
3. Insert one story (slug `e2e-test-<rand>`, `closes_at = now() - 1 minute`, `author_id = A.id`), one `seasons` row, one opening canon branch.
4. Insert two pending proposal branches `P1` (by S1) and `P2` (by S2).
5. Insert stakes: S1 → 30★ on P1, S2 → 50★ on P2. Snapshot both wallets.
6. `POST /api/public/cron/settle-rounds` with `apikey` header (uses preview URL by default, configurable via `BASE_URL` env).
7. Assert:
   - cron returned `settled: true`, `winnerBranchId === P2.id`.
   - `branches.P2` has `is_canon=true, is_proposal=false, ord=2`.
   - `branches.P1` unchanged.
   - `stakes` for S1 is `lost`, `settled_at != null`.
   - `stakes` for S2 is `won`, `payout=100`, `settled_at != null`.
   - `wallet_balances.S1.available` = before − 0 (already deducted at stake time), `pending` decreased by 30, `total_lost` increased by 30.
   - `wallet_balances.S2.available` increased by 100 (payout), `pending` decreased by 50, `total_won` increased by 50.
   - `notifications` has exactly: 1 row `stake_lost` for S1, 1 row `stake_won` for S2, 1 row `round_settled` for A. All `payload.storyId` matches.
   - `stories.closes_at` is ~24h in future.
8. Cleanup: delete the three auth users (CASCADE wipes branches/stakes/notifications/wallet).

Prints green ✓ / red ✗ per assertion, exits non-zero on any failure.

Run: `bun scripts/e2e-settle-round.ts`

## E2 — `docs/test-settle-round.md`

12-step manual UI checklist (create story, sign in second browser, stake, wait for cron, confirm live canon flip + bell ding + wallet move) for when you'd rather feel it than script it.

---

## What's next after D + E

(Same shortlist as before; my pick stays **#1**.)

1. **Discovery + first-time experience** — wire `/` to real `stories` ranked by recency + weekly stake volume; one-shot intro per account.
2. **Author live-round tooling** — `AuthorTools` panel with per-proposal stake breakdown, top stakers, "extend round 1h" button.
3. **Moderation + reporting** — `reports` table, one-tap report, `/admin` gated by `has_role('admin')`.
4. **Performance + share polish** — collapse story-page round-trips, dynamic OG tags from loader, prefetch next beat.

Approve to start. Or say which of 1–4 to plan next.
