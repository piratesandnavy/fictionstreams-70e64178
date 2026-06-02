# Elevate Onboarding

The current 3-step intro is too compressed: it tells users about beats, stake-to-back, and "pick a season" without ever explaining *why* this exists, what a round actually is, what ★ is, or what they get out of it. Copy is one-liners with no narrative. Let's turn it into a guided story.

## New flow (5 steps + payoff)

```text
01 hook        → what fiction streams is, in one sentence + animated beat thread
02 the loop    → rounds explained: propose · stake · canonize (animated diagram)
03 stake demo  → interactive (kept, expanded with outcome reveal)
04 the wallet  → what ★ is, how you earn, daily drip, why it matters
05 your pick   → season picker (kept, richer cards w/ tags + activity)
✓  payoff      → "you're in" screen: 50 ★ welcome grant, first prompt CTA
```

## Step-by-step changes

**01 Hook** — replace bare h2 with a 2-line narrative: "Propose the next line in the story. Stake on it. The readers vote. Winner line becomes canon." Add a subtle auto-playing animation: three beats fade in stacked, then a fourth slot pulses with cursor — shows the contribution loop visually before any words explain it.

**02 The loop (NEW)** — small annotated diagram of one round:
`propose (24h) → stake (12h) → canonize (winner becomes canon)`
Three pill-stages animate in sequence with captions. Resolves the biggest confusion: people don't know what a "round" is or how time works.

**03 Stake demo** — keep the interactive picker, but after pick:

- show a brief "round closes" animation
- reveal outcome: "your beat won → +18 ★ earned" or "didn't win → stake returned, no penalty"
- Teaches the actual economics, not just the gesture.

**04 The wallet (NEW)** — explain ★ explicitly:

- "★ is your stake. you start with 50."
- "earn ★ by backing winning beats or writing canon."
- "+5 ★ daily just for showing up."
- Mini visual: animated balance counting up.
- Removes the mystery — right now users see ★ in the topbar with no idea what it does.

**05 Season picker** — keep, but enrich each card: tag chips, live activity ("12 writing now"), round status pill ("round closes in 4h"). Makes the choice feel alive, not arbitrary.

**Payoff screen (NEW)** — after picking:

- "welcome. here's 50 ★ to start."
- single primary CTA → opens picked story
- secondary: "browse all stories"
- This is the moment of commitment; right now it just dumps you on a story page.

## UX upgrades across all steps

- **Back button** on steps 2–5 (currently no way to revisit). Bottom-left, mirrors "skip".
- **Progress dots** show step labels on hover, not just bars.
- **Persistent "what's this?" link** in topbar after dismissal → re-opens intro (already wired via `openIntro`, just needs a visible entry point — small `?` button near the wallet).
- **Slower transitions** (400→600ms) and proper `slide-in-from-right` per step so it feels like a story, not a form.
- **Mobile pass**: current modal is fine on desktop but cramped on mobile; use full-bleed with bottom-sheet action bar.

## Technical notes

- Stays in `src/components/fs/IntroOverlay.tsx`. Split each step into its own component file under `src/components/fs/intro/` (`StepHook.tsx`, `StepLoop.tsx`, `StepStake.tsx`, `StepWallet.tsx`, `StepPick.tsx`, `Payoff.tsx`) — current file will grow past 400 lines otherwise.
- Bump storage key to `fs_intro_v3` so existing users see the new flow once.
- Wire payoff's "50 ★ grant" to `useWallet` (set initial balance if first-run).
- Add `?` re-open button to `TopBar.tsx` (small, between notifications and wallet).
- No new deps; reuse `lucide-react`, existing tailwind animations.

## Out of scope

- Video / Lottie animations (use CSS only).
- Personalization beyond season pick (no genre quiz — that's a separate feature).
- A/B testing harness.