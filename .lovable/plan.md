## Scope
Two surfaces:
1. The 3-step intro overlay (`src/components/fs/IntroOverlay.tsx` + steps under `src/components/fs/intro/`).
2. A new post-publish onboarding moment triggered after the user's first story is created in `src/routes/create.tsx`.

No business-logic changes outside what's needed to grant the first-time reward and mark the moment as seen.

---

## 1. Intro overlay — layout & branding

File: `src/components/fs/IntroOverlay.tsx`

- **Center the primary CTA.** Bottom chrome becomes a single vertical stack, centered:
  - Row 1: the CTA button (`begin` / `continue` / `start your first story` / `sign in to start`), centered, same styling.
  - Row 2: progress dots, centered, just under the CTA.
  - Row 3: a centered, quiet `← back` link (italic, `text-ink/45`), hidden on step 0 (no `disabled:opacity-0` ghost slot).
  - Drop the current 3-column `justify-between` layout and the fixed `w-24` spacers.
- **Branding on step 1.** Add a small `fictionstreams` wordmark above the illustration on `StepWelcome` only — serif, lowercase, `text-ink/55`, tracked, with a thin hairline underline. Implement by passing a `brand` slot or by adding it directly inside `StepWelcome.tsx` above the SVG (preferred: edit `StepWelcome.tsx`, keep overlay untouched for branding).
- Close (X) button stays top-right.

## 2. Final intro step — inline sign-in

File: `src/components/fs/intro/StepInvite.tsx` (and a small change in `IntroOverlay.tsx`).

Goal: replace the "sign in to start" CTA path with a quiet, inline auth surface that still defers to the existing `SignInDialog` flows for anything heavier than Google + email/magic-link entry. Keep `signedIn ? "start your first story" : ...` button label only when signed in; when signed out, the bottom CTA disappears and the inline form owns the action.

Changes on `StepInvite` when `signedIn === false`:
- Keep the heading "Now, create your first fiction." and the illustration.
- Replace the subhead "Sign in to start your first story…" with a one-line italic note: "Sign in to begin — it takes a minute."
- Render a compact inline auth block beneath the note, visually minimal (no card, no ring; just inputs on a hairline divider so it doesn't shout):
  - A full-width "continue with google" text button (hairline border-bottom, no fill) that calls the same `lovable.auth.signInWithOAuth("google", …)` path used in `SignInDialog`.
  - A thin "or" divider.
  - A single email field + small "send magic link" inline action, calling `supabase.auth.signInWithOtp` like `SignInDialog`'s magic-link mode. On success, show an inline confirmation ("check your inbox — we'll bring you to your first story") instead of a toast-only flow.
  - A tiny "more options" text link that opens the existing `SignInDialog` via `openSignIn()` for users who want password / sign-up.

Coordination in `IntroOverlay.tsx`:
- When `step === 2 && !user`, hide the bottom CTA button entirely (keep dots + back). The inline form is the primary action.
- Leave the existing `awaitingAuth` effect intact — any successful sign-in (inline Google, inline magic link follow-up, or dialog) still triggers dismiss + navigate to `/create`.

## 3. Post-publish reward & voting hand-off

New overlay surfaced after the user's first successful story publish.

### Detection
- Use `localStorage` key `fs_first_publish_v1`. On successful `createMut` in `src/routes/create.tsx`, if the key is absent: set it, then instead of navigating directly to `/s/$storyId`, navigate there with a state flag (or set a second key `fs_show_reward_for=<storyId>`) and render the overlay on that destination. Simplest: render the overlay inline on `/create` after success and navigate from inside the overlay's CTA — avoids touching the story route.
  - Chosen approach: keep the user on a full-screen overlay rendered from `create.tsx` after `onSuccess`, then route to the discovery feed (`/`) filtered/anchored to the recommended story when they press the final CTA. Do not auto-navigate to the new story on first publish.

### Component
New file `src/components/fs/intro/StepFirstReward.tsx` (reuses the intro visual language: cream paper background `#f5f1e8`, serif headings, italic copy, hairline iconography).

Three slides in a single overlay, advanced with the same bottom chrome pattern as the intro (centered CTA, dots, back):

1. **Congratulations + reward grant**
   - Headline: "Your first fiction is live."
   - Sub: "Readers are arriving. Here's something to spend on the work you love."
   - Visual: a small constellation of 3 hairline stars animating in.
   - Reward chip: "+25 ★ added to your wallet" (number rendered from a constant `FIRST_PUBLISH_REWARD = 25`).
   - CTA: "what are stars?"

2. **What stars do**
   - Headline: "Stars back the beats you believe in."
   - Three vignettes (same `Vignette` grid pattern as `StepLoop`): **stake** ("put stars on a proposed beat — the highest-staked becomes canon"), **propose** ("write your own beat; if it wins, your stake returns with conviction"), **create** ("open new stories — readers spend stars to shape them").
   - CTA: "show me where to spend them"

3. **Lead into voting**
   - Headline: "Two stories need a vote right now."
   - Two compact story cards (title, tagline, time-left pill, current top-staked beat preview) pulled from the existing stories list — pick the 2 with the soonest-ending open round. Falls back to "most popular" (highest stakes total) if no rounds are closing soon.
   - Primary CTA: "jump to the vote" → navigates to the first card's `/s/$storyId/read` at the active beat.
   - Secondary text link: "see all open rounds" → `/` (discovery).

### Wallet credit
- Grant the +25 reward by calling a new server fn `grantFirstPublishBonusFn` in `src/lib/wallet.functions.ts` that:
  - Uses `requireSupabaseAuth` middleware.
  - Idempotently inserts a ledger row of type `reward` for `user_id` keyed on a unique `(user_id, reason='first_publish')` constraint; if already present, no-op.
  - Returns the new balance.
- If a ledger/rewards table or unique constraint doesn't exist yet, add a migration: `wallet_rewards` table (or extend existing ledger) with `user_id uuid`, `reason text`, `amount int`, `created_at timestamptz`, unique `(user_id, reason)`, plus the standard `GRANT` + RLS (`authenticated` can `select` own rows; inserts only via the server fn using service role — keep RLS strict, no client insert policy).
- Client refreshes wallet via `useWallet` query invalidation after the grant resolves; the chip in slide 1 reads the live balance delta optimistically (`prev + 25`) and reconciles on refetch.
- If the grant fails (network/race), still show the overlay but swap the chip text to "25 ★ on the way — check your wallet" and log the error; do not block onboarding.

### Story selection for slide 3
- Reuse the existing stories query (`["stories"]`) the user already invalidates on success. Sort client-side by `roundClosesAt` ascending where present and `stakesTotal` desc as a fallback. Take top 2. No new server fn needed for the MVP.

### Skipping
- A small "skip" link top-right of the overlay (mirrors the X in intro overlay) marks `fs_first_publish_v1` as set and navigates to `/s/$storyId` for the newly created story.

---

## Out of scope
- No changes to the existing `SignInDialog` itself — the inline form on step 3 calls the same Supabase methods directly and falls back to opening the dialog for password/forgot flows.
- No restyling of intro steps 1 and 2 beyond adding the wordmark on step 1.
- No changes to the staking math, ledger semantics, or the create form fields.
- Reward amount, copy, and the choice of "stars" as the label are first-pass — easy to tune later.

## Technical notes
- Files touched:
  - `src/components/fs/IntroOverlay.tsx` (bottom chrome layout, hide CTA on step 2 when signed out)
  - `src/components/fs/intro/StepWelcome.tsx` (wordmark)
  - `src/components/fs/intro/StepInvite.tsx` (inline auth block)
  - `src/routes/create.tsx` (render post-publish overlay on success, gate by `fs_first_publish_v1`)
  - New `src/components/fs/intro/StepFirstReward.tsx` (3-slide overlay component, self-contained)
  - `src/lib/wallet.functions.ts` (new `grantFirstPublishBonusFn`) + a migration for the idempotent reward row
  - `src/lib/use-wallet.ts` (optional: expose a `refresh()` after grant — query invalidation is enough)
- All overlays share the same `#f5f1e8` paper background, serif type scale, and dot-based progress to feel like one continuous onboarding language.
