# Start a Story — refresh

Scope: `src/routes/create.tsx` (+ minor inline cover step using existing `streamImage`/`uploadGeneratedCover`).

## 1. Visual consistency

- Match the rest of fictionstreams (minimal off-white surface, serif lowercase headings, thin foreground/10 dividers — drop the warm `bg-[#f4ede0]/60` panel on the opening epoch textarea so all three fields share the same hairline-underline treatment used elsewhere).
- Keep the step rail / preview rail / sticky bottom bar layout intact.

## 2. Placeholder-as-hint

- Remove the `hint` row from each Field on step 0.
- Move the instructional copy into the placeholder of its input, e.g.:
  - title placeholder → `lowercase looks best. 3+ characters.`
  - tagline placeholder → `one sentence. the line that makes a reader click.`
  - opening epoch placeholder → `280 characters. set the world. leave a door open for everyone else.`
  - genre keeps its inline pills, no hint row.
- Delete the example texts ("the long quiet", "every radio…", "the static on the radio…") and the bottom italic tip block under the opening epoch.

## 3. Genres

- Add `{ id: "comedy", label: "comedy" }` to `ALL_TAGS`. (Type addition to `StoryTag` in `src/lib/mock-stories.ts` if it's a union.)

## 4. Step 0 → Step 1 CTA

- Replace the generic `next →` button with a contextual `create a cover image →` button when `step === 0`. Other steps keep `next →` / `open to votes`.
- Clicking it advances to step 1 and immediately kicks off cover generation (see below).

## 5. Step 1 (cover) redesign

Replace the current step-1 UI (preview card + gradient grid + CoverPickerDialog trigger) with an inline auto-generate flow:

- On entering step 1, automatically call `streamImage('/api/generate-cover', { title, tagline, openingBeat })` once and stream into a centered 3:4 preview (reuse the partial-blur pattern from `CoverPickerDialog`).
- While generating: show the preview with blur + a small "drawing…" pill.
- When `isFinal`: show two buttons centered below the cover:
  - `regenerate` with a `pro` badge (disabled / `toast.info("regenerate is a pro feature — coming soon.")`, same as dialog).
  - `use this cover` → calls `uploadGeneratedCover`, stores the returned url into `coverUrl`, then advances to step 2.
- If generation fails: surface the error toast and show a single `try again` button.
- Keep gradient fallback logic for the preview rail, but drop the gradient picker UI from the main column (still applied behind the cover image as a fallback).
- The existing `CoverPickerDialog` and gallery/upload tabs are no longer reachable from create flow — remove the dialog import and trigger from this route (leave the component file in place; it's still used elsewhere if referenced).

## 6. Step 2 unchanged

Cadence + launch screen and the sticky launch button stay as-is.

## Technical notes

- New local state on the route: `coverGenerating: boolean`, `coverPreview: { dataUrl; b64; isFinal } | null`, `coverError: string | null`, `coverSaving: boolean`.
- A `useEffect` keyed on `step === 1 && !coverPreview && !coverGenerating && !coverUrl` triggers generation once.
- `useThis` mirrors `CoverPickerDialog.useThis`: reuse `optimizeForUpload` — extract it into `src/lib/cover-image.ts` so both the dialog and the route can import it (no behavior change in the dialog).
- No DB / schema / server-fn changes.
- No new dependencies.

## Out of scope

- Cadence step visuals.
- Desktop right-rail preview card (keeps current gradient+title preview).
- `CoverPickerDialog` internals.