## the problem (recap)

Onboarding is text-heavy, busy with chrome (map + side-quests), and ends in a passive "pick a season" — the reader leaves still a consumer, not an author. Redesign in New Yorker editorial style **and** turn the final beat into the user's first act of creation.

## visual direction: New Yorker, not dashboard

- **One spread per idea.** Big serif headline, one illustration, one short paragraph, one action.
- **Kill the chrome.** No treasure-map, no step labels, no side-quests. Replace with a 1px hairline progress rule at the top edge.
- **Image-led.** Each step gets a single hero illustration (ink-on-cream, loose linework, Tom Bachtell / Roz Chast spot-illustration register). Icons stay only as small marks in body.
- **Cut copy ~60%.** Per step: headline ≤8 words, italic deck ≤18 words, body ≤30 words.
- **Editorial type.** `font-serif` headlines in Title Case at 36–42px, italic deck 16px, body 13–14px. Small-caps eyebrow ("No. 02 — The Loop") in foreground/45. Lowercase brand voice survives in body, not in headlines.
- **Cream paper bg** (`#f7f4ec` with dark ink type) for the overlay only — breaks app theme intentionally, the way a magazine breaks from the website it's served on.

## new step structure (8 → 5)

1. **Welcome** — "Stories that grow with their readers." One illustration. CTA: *Begin*.
2. **The Loop** — merges current Hook + Loop. Propose → Stake → Canonize as a single three-vignette illustrated diagram.
3. **The Stake** — interactive demo stays (the one place interaction earns its keep); stripped of colored eyebrows.
4. **Your Wallet & Handle** — merges Wallet + Handle. Receipt-style ★ balance card + handle input on one page.
5. **Your First Story** *(new — replaces "pick a season")* — the reader becomes an author in three fields and a generated cover. Details below.

Payoff frontispiece: "You're in." + balance + CTA → opens the story they just created.

## step 5 in detail — "your first story"

A single editorial spread, three fields stacked, cover preview to the right (or below on mobile). The reader fills:

- **Title** — single-line input, serif display type, 80-char max. Placeholder: *"a working title — you can change it later"*.
- **Tagline** — single line, italic, 160-char max. Placeholder: *"one sentence that makes a stranger curious"*.
- **First beat** — textarea, 280-char max with live counter. Placeholder: *"the first line of canon. set the scene, leave a hook."* (Reuses the existing 280-char beat constraint from `createStoryFn`.)
- **Cover** — on user click,  creates a cover from `/api/generate-cover` (already Gemini Flash Image after the prior plan, fast + cheap). The PRO readers can hit *Regenerate* once or twice, free users cannot regenerate, they have to upgrade. No manual upload, no template picker — onboarding stays one-decision-per-screen.

Submit calls the existing `createStoryFn` (`src/lib/story.functions.ts`) with: `title`, `tagline`, `synopsis: tagline`, `openingBeat: firstBeat`, `gradient: "from-stone-200 to-stone-400"` (neutral default, the cover IS the visual), `coverUrl` from the optimized WebP upload via `uploadGeneratedCover`, `tags: ["origin"]` (single seed tag — we don't ask for tags during onboarding; the user can edit in the story's settings later), `cadenceHours: 24` (standard one-round-a-day default).

On success, the Payoff screen's CTA becomes *Open "Your Title"* and navigates to `/s/<id>`.

### graceful failures

- **Not signed in**: the step gates on `user` from `FsUiContext`. If somehow missing (handle step skipped via deep-link reopen), show a quiet "sign in to claim your story" affordance instead of the form. The handle step at #4 already establishes this, so it's a backstop.
- **Cover generation fails**: keep the form usable; submit with `coverUrl: null` and let the story open with its gradient default. Show an unobtrusive *retry cover* link, not a blocking error.
- **Submit fails** (e.g. handle missing, duplicate title collision): inline error under the submit button; don't dismiss the overlay.
- **Reader skips**: a small *skip — I'll start a story later* link under the submit button dismisses the overlay and lands them on `/` instead.

### what onboarding deliberately does NOT collect

- Tags beyond one seed — choosing tags is a content decision, not an onboarding one.
- Cadence — defaulted, editable on the story page.
- Synopsis separate from tagline — collapsed into tagline; author can expand later.
- Cover upload / template / gradient picker — `CoverPickerDialog` already exists for the full flow on `/create`; onboarding intentionally narrows the surface to one ai-generated cover.

This keeps onboarding to **three text inputs + one tap** and reuses the existing creation server function untouched.

## files to touch

- `src/components/fs/IntroOverlay.tsx` — strip map + side-quests, collapse to 5 steps, new layout shell, cream theme, swap the Pick step for FirstStory.
- `src/components/fs/intro/StepWelcome.tsx`, `StepLoop.tsx`, `StepStake.tsx`, `StepWallet.tsx`, `StepHandle.tsx`, `Payoff.tsx` — rewrite copy + layout; merge Hook into Loop; merge Wallet+Handle.
- `src/components/fs/intro/StepHook.tsx`, `StepPick.tsx` — delete.
- `**src/components/fs/intro/StepFirstStory.tsx**` *(new)* — three inputs + generated cover  + submit, using the existing `streamImage` helper and `createStoryFn` / `uploadGeneratedCover` server functions. Mirrors the cover-optimization (768×1024 WebP @ 0.82) already in `CoverPickerDialog`.
- `src/assets/onboarding/*.png` — 5 illustrations (welcome, loop, stake, wallet, first-story).
- `src/styles.css` — one new token for the cream paper bg.

## what gets deleted

- Treasure-map block, side-quests, `STEP_LABELS`, `SideQuest`, `PROGRESS_KEY` persistence, per-step colored eyebrows, `slide-in-from-right-4` motion (replaced with a single 200ms cross-fade).

## one thing I need from you

The cream-paper background is the single biggest visual lever. Two options:

- **A. Full editorial commitment** — cream bg + dark ink type for the onboarding overlay only, regardless of app theme. Most authentic.
- **B. Theme-respecting** — keep dark bg in dark mode, cream only in light mode. Safer, less striking.

I'll default to **A** unless you say otherwise.