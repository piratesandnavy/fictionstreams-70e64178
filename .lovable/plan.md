# Real backend

Move fictionStreams off mocks: enable Lovable Cloud, set up auth that "just works" and stays signed in, and back every screen with real Postgres data. Done in three phases so the app keeps working end‑to‑end at every step.

## Phase 1 — Cloud + auth

### Enable
- Turn on Lovable Cloud (provisions Postgres, Auth, Storage).
- Configure social auth: **Google** (one‑tap-style consent) via the managed provider.

### Sign‑in options (offered side by side)
1. **Continue with Google** — one click, no form. Default primary button.
2. **Email + password** — fallback. Used for both sign‑up and sign‑in (same form, "create account" toggles to set a password the first time).
3. **Magic link by email** — passwordless, sent via Supabase Auth, lands back on the app via deep link.

The current `@handle + hue` localStorage flow stays as the *first‑time profile setup* (step 05 of the treasure map), but after auth: handle/hue are persisted to a `profiles` row keyed to `auth.uid()`.

### Stay signed in on the device
- Use Supabase Auth's default `persistSession: true` + `autoRefreshToken: true` against `localStorage` — survives refresh and browser restart on the same device.
- Wire `onAuthStateChange` once at `__root.tsx` to invalidate router + react‑query caches on `SIGNED_IN`/`SIGNED_OUT`/`TOKEN_REFRESHED`.
- New `/login` route + `/auth/callback` route for OAuth return. `_authenticated` layout route protects anything that requires login (create story, wallet writes, notifications, profile edit). Public surface (discovery, reader, search, public profiles) stays anonymous‑readable.

### Email/password polish
- Show "forgot password?" → calls `resetPasswordForEmail` with `redirectTo: origin + "/reset-password"`.
- Build `/reset-password` page (required, public route).
- Enable HIBP leaked‑password check.

## Phase 2 — Schema

All tables in `public`, RLS enabled, explicit GRANTs. Roles in a separate `user_roles` table (no role columns on profiles).

```
profiles            id (=auth.uid) · handle uniq · hue · bio · created_at
user_roles          user_id · role (admin|moderator|user)

stories             id · slug uniq · title · tagline · synopsis · author_id
                    gradient · cover_url · status · tags text[]
                    cadence_seconds · seasons_count · current_round_id · created_at
seasons             id · story_id · number · title · status

rounds              id · story_id · season_id · number · status
                    (open|locking|settling|settled)
                    opens_at · closes_at · settled_at · parent_branch_id
branches            id · round_id · story_id · author_id · text(280)
                    beat_label · weight (high|mid|low)
                    is_canon · is_proposal · created_at
                    (canon beats: is_canon=true; proposals: is_proposal=true;
                     alternates after settlement: both false)

stakes              id · user_id · round_id · branch_id · amount
                    status (active|won|lost|refunded) · created_at · settled_at
branch_notes        id · branch_id · user_id · text · created_at
branch_reactions    branch_id · user_id · emoji   (PK composite)

follows             follower_id · followee_id     (PK composite)
notifications       id · user_id · type · payload jsonb · read_at · created_at
wallet_balances     user_id (PK) · balance · lifetime_earned   (cache)
```

Derived/computed: `votePct` per branch from `sum(stakes.amount)` in that round; wallet `pending` from `stakes where status='active'`; `winRate` from settled stakes. `wallet_balances` is maintained by triggers on `stakes` to avoid recompute on every read.

### RLS sketch
- `profiles`: anyone authenticated can SELECT; users UPDATE only their row.
- `stories`, `seasons`, `rounds`, `branches`, `branch_notes`, `branch_reactions`: public SELECT (the app is a reading app). INSERT/UPDATE restricted: author can write their own story; any authenticated user can INSERT a `branches` row scoped to an open `round_id`; notes/reactions scoped to `auth.uid()`.
- `stakes`: user SELECT own + aggregates exposed via a `public_round_totals` view; INSERT only own with `auth.uid() = user_id` and `amount <= wallet_balances.balance`.
- `notifications`, `follows`, `wallet_balances`: owner‑only.
- `user_roles`: read via `public.has_role()` security‑definer function (no recursion).

### Seed
Port the existing `mock-stories.ts` + `mock-stories-data.ts` content into a one‑off SQL seed so the app launches with the same 5 stories, seasons, canon beats, and current proposals — under a `@ghost_` system author. Cover assets continue to ship from `src/assets/covers`.

## Phase 3 — Wire the app to the DB

Read path uses TanStack Query + `createServerFn` (loader → `ensureQueryData` → component `useSuspenseQuery`). Public reads use `supabaseAdmin` server fns scoped by slug/id with safe column projection; user‑scoped reads use `requireSupabaseAuth`.

| Screen | Server fn |
|---|---|
| `/` discovery rails | `listStoriesForDiscovery({ rail })` |
| `/search` | `searchStories(q)` (Postgres `ilike` + tag filter; later: `pg_trgm`) |
| `/s/$slug` reader | `getStoryWithRound(slug)` |
| `/s/$slug/read` | same + pagination over canon |
| `/u/$handle` | `getProfile(handle)` + their stories/contributions |
| `/create` | `createStory(input)` (auth) |
| Wallet drawer | `getWallet()` + `listLedger()` (auth) |
| Notifications bell | `listNotifications()` + `markRead(id)` (auth) |
| Stake action | `placeStake({ branchId, amount })` (auth) |
| Compose proposal | `proposeBranch({ roundId, text })` (auth) |
| Note / reaction | `addNote`, `toggleReaction` (auth) |

`PendingProposal`, `Composer`, `WalletDrawer`, `NotificationsBell`, `FsUiContext` swap their localStorage shims for `useMutation` against these server fns with optimistic updates so the existing snappy UX is preserved.

Mock files (`mock-stories*.ts`, `mock-wallet.ts`, `mock-notifications.ts`, `mock-story.ts`) are deleted after the migration; their TypeScript types move into `src/lib/types.ts` and are regenerated from Supabase via the generated `database.types.ts`.

## Out of scope (next steps after this lands)

- "Live the loop" auto‑settlement ticker (now trivial — just a server fn called from a cron / on read with `closes_at < now()`).
- Realtime subscriptions on rounds + notifications (Supabase channels).
- Author cockpit `/studio`.
- Storage bucket for user cover uploads (currently using bundled assets).
- Apple sign‑in, SMS, SSO.

## Verification

After each phase: discovery loads from DB, a logged‑in user can stake → see the row in their wallet → see a notification → refresh and still be signed in with state intact. RLS verified by signing out and confirming every write fails while public reads succeed.
