## Goal

Replace the single radio/static sample thread on the onboarding "step 01" screen with a stronger set of story examples — at least 3 distinct genres — so new users immediately get the range of what fictionStreams can be.

## Scope

- `src/components/fs/intro/StepHook.tsx` only. No data model, route, or styling-system changes.

## What changes

Rotate through 3 short example threads instead of one static thread. Each thread is 3 canon beats + the same "you · write what happens next…" prompt, in a different genre so the user sees variety. The active thread is shown; small dot indicators below let users tap to switch, and threads also auto-advance every ~4.5s (pause on user interaction).

### Proposed threads

**1. Noir mystery** (replaces current)
- `@mira` — the static on the radio didn't sound like noise anymore.
- `@0xlyra · canon` — i turned the dial, but the breath followed me.
- `@vance · canon` — i pulled over. the dial kept turning on its own.

**2. Cozy sci-fi**
- `@junewatch` — the lighthouse blinked twice, then a third time it shouldn't have.
- `@tideforms · canon` — the keeper hadn't been human for sixty-two years.
- `@orrin · canon` — she poured me tea and asked what year i thought it was.

**3. Modern romance**
- `@petalcode` — he left his umbrella. on purpose, i think.
- `@nineofcups · canon` — i wore it like a coat to the coffee shop on tuesday.
- `@halffull · canon` — he was already there, ordering for two.

(Final wording flexible during build; intent is one eerie, one wistful/sci-fi, one tender — three distinct emotional registers.)

## UX details

- Indicators: 3 small dashes under the thread (same visual language as the existing step-progress bar at the top). Active dash = `bg-accent`, inactive = `bg-foreground/15`.
- Auto-advance every 4500ms via `setInterval`. Clicking a dash stops auto-advance for the session and jumps to that thread.
- Transition: fade + small slide between threads using `key={index}` on the thread container so the existing `animate-in fade-in slide-in-from-bottom-2` triggers on each switch.
- Composer-style "you · write what happens next…" block stays anchored below the thread (does not re-animate on every switch — kept outside the keyed container).

## Out of scope

- Changing copy of the headline / subhead.
- Editing other intro steps.
- Pulling samples from `mock-stories.ts` (these are hand-written for tone, not tied to real stories).
