# Next 9 — writing loop, world depth, polish

Mock data only. No backend. Existing parchment language (Instrument Serif + Inter, lowercase, semantic tokens). Builds on the routing and `FsUiContext` already in place.

## Group A — the writing loop (turns the app from readable to playable)

### 1. Branch composer modal
Composer exists inline but is always-on and minimal. Promote to a real modal flow.
- New `ComposerDialog` (Radix `Dialog`) — opens from a `+ propose a branch` button under each canonical branch and from the round footer on `s.$storyId`.
- Shows the parent beat as quoted context at top, 280-char textarea with live counter (color shifts at 240 / 260 / 280), beat-tag dropdown (locked when round has a beat), stake slider (5–200 ★, snapping to 5/10/25/50/100/200), live cost preview, submit + cancel.
- If signed out → open `SignInDialog` instead.
- On submit: push proposal into local round state via new `useRound(storyId)` hook backed by `localStorage`. Toast confirm ("staked 25 ★ on your branch").
- Replace existing inline `Composer` usage with the modal trigger.

### 2. Voting on pending proposals
`PendingProposal` has a one-shot vote. Make it a real stake action.
- Replace single vote with a stake-stars popover: 5 / 10 / 25 / 50 / 100 quick chips + custom input.
- Show wallet star balance from `mock-wallet` and disable amounts above it.
- 8-second undo window after staking (snackbar with countdown ring; restores stars + tally).
- Live tally bar animates; show "you staked X ★" badge once staked.
- Persist per-round votes in `localStorage` keyed by `storyId:roundId:userHandle`.

### 3. Round timer
Real countdown wherever a pending round is shown.
- New `useCountdown(targetIso)` hook → returns `{ d, h, m, s, totalMs, phase }` where phase is `live` / `closing-soon` (<1h) / `closed`.
- Add `closesAt` ISO strings to mock rounds in `mock-story.ts` (rolling near-future timestamps generated from `Date.now()` at import so they always feel live).
- Render in `SeasonSwitcher` header, `PendingProposal` footer ("closes in 2h 14m"), and discovery card stats ("ends in 38m").
- `closing-soon` adds an accent pulse and the word `closing soon` in lowercase.
- On `closed`, lock voting + composer for that round and show "round closed — canonical announced shortly."

## Group B — world feels populated

### 4. Author profile depth (`/u/$handle`)
Currently a stub. Build out the full page.
- Header: large avatar (hue chip + initial), `@handle`, bio, joined date, follow / following toggle button (mock state in `FsUiContext`).
- Stat row: branches written · branches won · win rate · total ★ earned.
- Tabs: `written` (list of their `Branch`es with story link), `won` (canonical wins with story + beat), `staked-in` (stories they've contributed to), `activity` (recent feed of writes + wins + follows).
- Wire `AuthorLink` cmd/ctrl-click navigation to land here; clicking the chip without modifier still opens `AuthorSheet`.

### 5. Following + personalized feed
- Add `following: Set<string>`, `follow(handle)`, `unfollow(handle)`, `isFollowing(handle)` to `FsUiContext`, persisted in `localStorage`.
- Discovery feed (`/`) gains a top segmented control: `all` · `following` · `live` · `new` · `ending soon`.
- `following` tab filters `mock-stories` to those with at least one followed contributor; empty state suggests authors to follow with a 3-up `AuthorLink` row.

### 6. Story detail header
Stories currently dump straight into the canonical scroll. Add a proper masthead at the top of `s.$storyId`.
- Cover (gradient-from-hue), title, one-line tagline, synopsis (2–3 lines), season pill row, top-3 contributors stack, big `read` CTA → `/s/$storyId/read`, secondary `jump to live round` CTA → scrolls to pending proposal.
- Sticky compact version that collapses on scroll, showing title + read button only.

## Group C — polish the existing surfaces

### 7. Reactions & notes wiring
- Seed `reactions` and `notes` on every canonical branch in `mock-story.ts` (small mixed counts, 0–3 notes each) so the rails feel inhabited.
- Reactions: clicking adds to that emoji and switches your prior reaction (one-per-user). Animate +1 floater.
- Notes: support replies (one level of nesting). Composer placeholder rotates ("leave a margin note…", "what landed?", "challenge this beat…"). Show note count badge on the collapsed `note` button.

### 8. Keyboard nav in reader mode
- `j` / `k` → next / previous chapter break (smooth-scroll, with subtle flash on the target).
- `r` → toggle reader mode from anywhere in a story route.
- `/` → focus search route (navigate to `/search` if not already there).
- `?` → show a small keymap overlay (Radix `Dialog`).
- Helper hook `useShortcuts(map)` that ignores when typing in inputs/textareas/contenteditable.

### 9. Story-level author tools
Visible only when `user.handle === story.author`.
- Floating `author tools` pill at bottom-right of `s.$storyId` opens a small panel:
  - `close round early` (locks the live round, shows "closed by author")
  - `pin a beat` (choose from current branch beats; pinned beat sticks to top of next round's composer as `lockedBeat`)
  - `mark as canon` (override winner from current proposals — adds a "chosen by author" tag)
- All mock, persisted per-story in `localStorage`.

## Routing summary
No new routes; existing `/`, `/s/$storyId`, `/s/$storyId/read`, `/u/$handle`, `/search` cover everything. Search params used only for the existing beat filter on `s.$storyId`.

## Shared infra
- Extend `mock-story.ts`: `closesAt` on rounds, seeded `reactions` + `notes` on branches, `pinnedBeat?` + `author` on story.
- New: `src/lib/use-countdown.ts`, `src/lib/use-round.ts` (per-story round state in `localStorage`), `src/lib/use-shortcuts.ts`, `src/lib/use-local-state.ts` (typed `localStorage` helper).
- `FsUiContext` gains: `following`, `follow`, `unfollow`, `isFollowing`.
- New components: `ComposerDialog`, `StakePopover`, `CountdownPill`, `StoryHeader`, `StoryHeaderSticky`, `AuthorTools`, `KeymapOverlay`, profile-page subcomponents (`ProfileHeader`, `ProfileStats`, `ProfileTabs`, `ActivityRow`).

## Build order
1. Mock data extensions (`closesAt`, reactions/notes seeds, story author + pinnedBeat) and `mock-stories` author wiring.
2. Hooks (`useCountdown`, `useLocalState`, `useRound`, `useShortcuts`).
3. `FsUiContext` follow state.
4. `CountdownPill` + integrate everywhere (#3).
5. `ComposerDialog` + replace inline composer (#1).
6. `StakePopover` + rework `PendingProposal` (#2).
7. Reactions + notes seeding and reply threading (#7).
8. `StoryHeader` + sticky variant (#6).
9. Profile page buildout (#4).
10. Discovery feed tabs + following filter (#5).
11. Keyboard shortcuts + keymap overlay (#8).
12. `AuthorTools` panel (#9).

## Out of scope
Real backend, real wallet, real-time multi-user updates, server-driven round closing (timer is client-clock), cross-story branch routing, mobile gestures beyond what the existing components already do.