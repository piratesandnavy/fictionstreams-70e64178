# Polish pass: transitions, profile card, estate, dictation

## 1. Soft dissolve transition (story + profile pages)

Goal: a powerpoint-style **soft dissolve** — not a flat fade, but a grainy/blurred reveal that gradually settles.

- Add a reusable `<SoftDissolve>` wrapper in `src/components/fs/SoftDissolve.tsx`.
- Implementation: on mount, animate from `opacity: 0`, `filter: blur(14px) saturate(0.85)`, `transform: scale(1.015)` → `opacity: 1`, `filter: none`, `transform: none` over ~700ms with `cubic-bezier(0.22, 1, 0.36, 1)`. Add a faint masked noise overlay (SVG turbulence) that fades out in the same window to give the "soft dissolve" grain rather than a flat opacity fade. Respect `prefers-reduced-motion` (skip the effect).
- Wrap the root of:
  - `src/routes/s.$storyId.index.tsx` (story page)
  - `src/routes/u.$handle.tsx` (profile page)

## 2. Opening epoch — larger font

In `src/routes/create.tsx` line 791, bump the textarea from `text-[15px]` to `text-xl leading-relaxed` (and the title above stays as-is). Counter row stays small.

## 3. Profile card — remove top whitespace, integrate back button

In `src/routes/u.$handle.tsx`:
- Remove the sticky `<header>` block (the row with `BackButton` + "profile" label) on the mobile identity card view.
- Inside the mobile identity card (the rounded gradient panel), add a small back chevron in the top-left corner mirroring the existing `#1 / 12` rank pill on the right. Uses `BackButton` with `fallback={{ to: "/" }}` styled as a soft ring pill matching the rank pill.
- Reduce the `pt-8` on `<main>` so the card sits closer to the top.
- Desktop (`lg:` shell) keeps its existing back button row since the rail layout needs the header.

## 4. Estate section — simplified

Current `EstateOwn` shows net lifetime + a 3-segment bar + 3 legend dots + add credits — too many concepts at once.

Redesign in `src/components/fs/profile/Estate.tsx`:
- Top line: **available balance** as the hero number (`★ {balance}`), with `+ add credits` as a small inline action.
- Second line, muted: `{pending} pending` only when `pending > 0`.
- Divider, then a single quiet stat: `lifetime · +{earned} / −{lost}` in one row, tabular-nums, no bar chart.
- Drop the segmented bar entirely.
- `EstatePublic` unchanged.

## 5. Dictation on text inputs

Add a reusable `useDictation()` hook in `src/hooks/use-dictation.ts` wrapping the Web Speech API (`window.SpeechRecognition || window.webkitSpeechRecognition`). Returns `{ supported, listening, start, stop, toggle }` and emits incremental transcript via a callback. Gracefully no-op on unsupported browsers (Safari needs webkit prefix; Firefox unsupported → hide button).

Add a small `<DictateButton>` component (mic icon, pulses while listening) in `src/components/fs/DictateButton.tsx`.

Wire it into the main composition surfaces:
- `src/components/fs/Composer.tsx` / `ComposerDialog.tsx` — beat textarea
- `src/routes/create.tsx` — title, tagline, opening epoch fields
- `src/routes/u.$handle.tsx` — bio textarea in the edit sheet

Each integration appends recognized text to the current value at caret end. Button only renders when `supported`.

## Technical notes

- Web Speech API is browser-only; guard with `typeof window !== "undefined"` and feature-detect inside `useEffect`/event handlers — never at module scope (SSR safe).
- No backend changes, no migrations.
- No new dependencies (Web Speech is native; transitions use CSS + a tiny inline SVG noise data-URL).

## Files

Created:
- `src/components/fs/SoftDissolve.tsx`
- `src/hooks/use-dictation.ts`
- `src/components/fs/DictateButton.tsx`

Edited:
- `src/routes/s.$storyId.index.tsx` (wrap in SoftDissolve)
- `src/routes/u.$handle.tsx` (wrap, remove header, integrate back into card, dictation on bio)
- `src/routes/create.tsx` (larger epoch font, dictation on inputs)
- `src/components/fs/profile/Estate.tsx` (simplified EstateOwn)
- `src/components/fs/Composer.tsx`, `ComposerDialog.tsx` (dictation button)
