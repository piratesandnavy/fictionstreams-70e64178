# Manual settle-round QA checklist

Use this when you want to feel the live flow rather than run the script.

Prereqs: two browsers (or one + incognito), both signed in to different accounts.

1. Browser A: open `/create` and ship a story. Note its slug.
2. Browser A: open the story. Confirm an opening canon paragraph is visible.
3. Browser A: open DB tools and set `stories.closes_at` to `now() + 2 minutes` for this story (or use the in-app round controls if shorter cadence is wired).
4. Browser B: sign in with a different account, open the same story URL.
5. Browser B: hit "propose" and submit a beat. It should appear in Browser A within ~1s without refresh (realtime: branches).
6. Browser A: from a third account if available, stake 50★ on Browser B's proposal. From Browser B's account, stake 10★ on a different proposal (or skip if only two accounts).
7. Browser A: open the wallet drawer in the stakers' tabs; note `pending` increased and `available` decreased.
8. Wait until `closes_at` is in the past (or POST `/api/public/cron/settle-rounds` with the `apikey` header to trigger immediately). Cron runs every minute.
9. Within ~1s of settlement, Browser A and B should both show:
   - canon paragraph updates to the winning proposal
   - winning proposal removed from the proposal list
   - "settling…" pill disappears, countdown resets to ~24h
10. The winning staker's notifications bell shows a dot; opening it shows `your pick became canon`.
11. The losing staker's bell shows `round settled`.
12. Both wallets refresh: winner's `available` increased by `2× stake`, loser's `total_lost` increased, both `pending` decreased.

If any step fails, check `server-function-logs --search settle-rounds` and re-run `bun scripts/e2e-settle-round.ts` for a deterministic repro.
