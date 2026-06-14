# Group "close round" vote

## Behavior

- The top-bar `close` pill keeps its current look and label by default, for every signed-in viewer (today it only shows when a dev `onAdvanceTime` is wired; this change makes it always present on live stories).
- On click → cast a vote (idempotent per user per round). Only **after the caller has voted**, the pill morphs to show `close  x/y`:
  - `x` = unique users who voted to close this round
  - `y` = unique current-round contributors (deduped authors of pending proposals in this round) ∪ unique close-voters, so y is never less than x and never 0.
- When `x / y > 0.5` the round settles immediately on the top-staked proposal (same path as the existing author "mark canon"), and every contributor gets a notification: `group voted to close *<story>* early — *<winner>*'s beat is canon.`
- Author's existing manual close in `AuthorTools` stays untouched.
- Signed-out users clicking close → open the sign-in dialog (existing `openSignIn`); no vote recorded.
- The `1,585 ★` wallet pill is left as-is.

## Backend (Lovable Cloud)

New table `public.close_votes`:
- `story_id uuid not null`, `round_key text not null` (= current canonical parent branch id, or `'__genesis__'`), `user_id uuid not null`, `created_at timestamptz default now()`
- unique `(story_id, round_key, user_id)`
- standard GRANTs, RLS on
- policies: authenticated may `select` any row; authenticated may `insert` rows where `user_id = auth.uid()`; no update/delete

New server functions in `src/lib/story.functions.ts`:
- `getCloseVoteTallyFn({ storyId })` — public; resolves `roundKey` from latest canonical branch, returns `{ roundKey, votes, contributors, voted }` where `voted` reflects the caller (uses admin client for contributor/vote counts; checks caller via optional auth header).
- `castCloseVoteFn({ storyId })` — `requireSupabaseAuth`; resolves `roundKey`; upserts the vote; recomputes tally; if `votes / contributors > 0.5`, runs the same settlement logic as `markCanonFn` (top-staked proposal wins; fan out `round_settled` notifications to every contributor + close-voter with the "group voted to close early" copy); returns `{ votes, contributors, voted: true, settled, winnerBranchId? }`.

## Frontend

`TopBar.tsx`:
- Replace the `onAdvanceTime`-gated button with an always-rendered close pill driven by a new prop `closeVote: { votes, contributors, voted, pending, onVote }`.
- Render rules:
  - default → `<FastForward /> close` (current look)
  - `voted` (or `votes > 0` once we've voted) → `<FastForward /> close  x/y` with subtle accent ring
  - `pending` → disabled + spinner
- Keep tooltip: "vote to close this round early — needs >51% of contributors".

`s.$storyId.index.tsx`:
- `useQuery(closeVoteTallyQuery(storyId))` with `refetchInterval: 10_000`.
- Extend `useRealtimeStory` to subscribe to `close_votes` rows for this story and invalidate the tally query.
- `useMutation(castCloseVoteFn)`; on success invalidate tally + story; if `settled`, also invalidate wallet and toast `round closed early by the group`.
- Compose `closeVote` prop and pass to `TopBar`. If no user, `onVote` calls `openSignIn`.

## Out of scope

- Wallet pill styling/number (unchanged).
- Author override flow in `AuthorTools` (unchanged).
- Vote-withdrawal UX — votes are one-way for this round.
