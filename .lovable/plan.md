## Goal

Turn the small countdown chip on "closing soon" rail cards into a prominent urgency cue so users feel the opportunity slipping and tap in to vote.

## Scope

- `src/components/fs/CountdownPill.tsx` — add a new `urgent` variant.
- `src/routes/index.tsx` Rail cards — use the urgent variant on the cover, plus a soft pulsing border when time is running out.
- Do **not** touch the StoryCard main feed pill, story page TopBar, or the underlying `useCountdown` logic.

## Design moves

**1. New `urgent` variant in CountdownPill**

A pill that grows in visual weight as deadline nears:

- Base (normal countdown): semi-opaque dark chip, white tabular-nums time, tiny "closes in" label above. Slightly larger text (`text-[11px]` for time, `text-[9px]` uppercase tracked for label).
- `closing-soon` phase: switch to filled `bg-accent text-accent-foreground`, drop the label to just "closing", time becomes `text-[13px] font-medium`, add a pulsing dot and a soft `shadow-[0_0_0_4px_color-mix(in_oklab,var(--accent)_25%,transparent)]` halo. Subtle scale pulse animation (1s ease-in-out infinite, ~1.0 → 1.04).
- `closed`: muted dark chip "round closed".
- `pending`: hidden (return null) — no value showing "—" on a hero overlay.

**2. Rail card placement**

- Move pill from `top-2 left-2` to `top-2 right-2` so it reads as a status badge on the cover.
- When `closing-soon`, also add a 1px `ring-accent/60` + matching subtle outer glow on the card frame itself so the whole card signals urgency, not just the chip.
- Keep card hover/scale behavior intact.

**3. Rail header**

When the rail is `closing soon` and at least one item is in `closing-soon` phase, color the rail label icon + text in `text-accent` and add the same pulsing dot used in the pill. Reinforces the section's stakes without adding new copy.

## Out of scope

- Copy changes beyond "closing" / "closes in".
- New animations on the StoryCard main grid (the big cards already have their own `closes in 1h` chip — leave as-is for this pass; we can extend after approval if wanted).
- Countdown threshold tuning in `useCountdown`.

## Technical notes

- `urgent` variant returns `null` for `pending` (caller already guards `s.closesAt && s.status !== "ended"`, so this is safe).
- Pulse animation: add a small `@keyframes` in `src/styles.css` (`urgent-pulse`) or use Tailwind's `animate-pulse` on the halo layer and a CSS `transform` keyframe on the chip wrapper. Prefer a single dedicated keyframe so the pulse is gentler than `animate-pulse` (which fades opacity to 50%).
- Accent color already exists as `--accent` token; no new tokens needed.
- Rail accent activation: compute `const anyUrgent = items.some(s => isClosingSoon(s.closesAt))` inside Rail; reuse `useCountdown` indirectly by checking remaining ms inline (cheap, runs once per render).
