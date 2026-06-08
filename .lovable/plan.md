# Vote-now rail → shortcut straight to voting

Right now, every rail card on the home page (`vote now`, `trending`, `for you`) opens the reader (`/s/$storyId/read`), which lands the user on the gate with "start from the beginning" highlighted. For stories in the `vote now` rail, the actual intent is to vote on the open decision — not to start reading from beat 1.

## Change

In `src/routes/index.tsx`:

- Add an optional `voteTarget?: boolean` prop to `Rail`.
- When `voteTarget` is true, override `linkProps` for every card in that rail to:
  ```ts
  { to: "/s/$storyId", params: { storyId: s.id }, hash: "pending" }
  ```
  This goes to the story page's pending-decision section — the same place the reader's "jump to the latest beat" button already navigates to (see `src/routes/s.$storyId.read.tsx` line ~477, which uses `hash: "pending"`).
- Pass `voteTarget` on the `vote now` rail only:
  ```tsx
  <Rail icon={<Clock className="size-3" />} label="vote now" stories={closingSoon} voteTarget />
  ```
- Leave `trending` and `for you` rails unchanged (they still go to the reader).

## Out of scope

- No change to the reader gate, the gate copy, or the "jump to the latest beat" button — that affordance stays for users who arrive via other paths.
- No change to `closingSoon` selection logic, the countdown pill, or rail styling.
- No routing, server-fn, or auth changes.
