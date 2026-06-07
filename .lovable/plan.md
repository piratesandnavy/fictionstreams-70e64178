# Sigil + Three Organs profile

Replace `/u/$handle` with one scrollable surface that merges identity, peer rank, voice, live convictions, and wealth. Fold the wallet page into it.

## Layout

```text
┌────────────────────────────────────────────────────┐
│        [ SIGIL ]            #47 / 1,204            │
│        @purmehdi                                   │
│        joined · 84 canonized words                 │
├────────────────────────────────────────────────────┤
│  VOICE — auto-advancing marquee of canon beats     │
├────────────────────────────────────────────────────┤
│  CONVICTION — live stakes (own) / aggregate (others)│
├────────────────────────────────────────────────────┤
│  ESTATE — sculptural bar + lifetime numeral        │
└────────────────────────────────────────────────────┘
```

Mobile: stacks. `sm+`: sigil left rail, three organs in a row.

## Components

**Sigil** — deterministic SVG from `seed = hash(handle + accepted + biggestWonStake)` via `mulberry32`. Concentric arcs + radial spokes + inner glyph. The user's `hue` tints one accent stroke. 1.2s flare animation when `accepted` or `biggestWonStake` has increased since last visit (`localStorage` cache).

**Voice** — 7s auto-advance through `author.recent` (already returned). 600ms crossfade. Pause on hover/focus. Click → deep-link to that branch via existing `?beat=`. Meta: story title (linked) · beat ord.

**Conviction**
- Own profile: real list from `useWallet().ledger` filtered to `status === 'active'`. Amount → 1–5 filled dots, story title, `CountdownPill`.
- Other profile: single aggregate sentence ("23 active convictions across 7 stories"). No per-stake amounts.

**Estate**
- Own profile: bar split `available | pending | total_won` from `wallet_balances`, large numeral above = `total_won − total_lost`. Inline "+ add credits" reuses the existing top-up flow.
- Other profile: only lifetime winnings (no balance, no pending).

**Peer rank chip** — `#47 / 1,204` by canonized words. New server fn does one grouped query.

## Data

Extend `src/lib/author.functions.ts`:
- `getAuthorProfileFn` adds: `canonizedWords`, `biggestWonStake`, `lifetimeWon`, `activeStakeCount`, `activeStakeStoryCount`.
- New `getAuthorRankFn({ handle })` → `{ rank, total }` ranked by canonized words.

No schema changes; all from `branches` + `stakes` + `wallet_balances` + `profiles`.

## Wallet merge

- Wallet icon in the top bar points to `/u/$myHandle` for signed-in users.
- `WalletDrawer` survives only as a "+credits" popover triggered from Estate.
- Tabs (`written` / `staked-in` / `activity`) deleted; their content lives in Voice + Conviction.

## Files

**New**
- `src/lib/sigil.ts` — mulberry32, hash, seed-to-shape spec
- `src/components/fs/profile/Sigil.tsx`
- `src/components/fs/profile/Voice.tsx`
- `src/components/fs/profile/Conviction.tsx`
- `src/components/fs/profile/Estate.tsx`

**Edited**
- `src/routes/u.$handle.tsx` — full rewrite, no tabs
- `src/lib/author.functions.ts` — extend `getAuthorProfileFn`, add `getAuthorRankFn`
- `src/components/fs/TopBar.tsx` — wallet icon → own profile; keep top-up popover

**Untouched:** wallet schema, stakes, branches, reader.

## Design

Only existing tokens (`foreground`, `accent`, `background`, user `hue`). One hairline divider between bands. Heavy serif on Voice + Estate numeral; rest is existing small lowercase sans. SSR-safe (deterministic sigil seed). Skeleton = sigil ring + four hairlines.

## Empty states

- No canonized beats → Voice: *"hasn't shaped canon yet — still in the proposal storm."*
- No convictions → Conviction line collapses to *"no live convictions."*
- Zero lifetime winnings on public profile → Estate hidden.
