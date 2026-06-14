# Refine "start a story" workflow

Files: `src/routes/create.tsx`, `src/lib/mock-stories.ts`, `src/routes/index.tsx`, `src/routes/api/generate-cover.ts`.

## 1. Step 1 — the pitch

In `create.tsx`:

- Reorder fields: title → genre → opening epoch → **tagline** (tagline moves to the bottom).
- Bump tagline typography: render with `text-2xl font-serif` (same scale as title) instead of `text-base`, keep textarea behavior and char counter.
- Genre row becomes a single horizontal scroll strip (`flex gap-1.5 overflow-x-auto -mx-6 px-6 snap-x`) instead of wrapping.
- Expand genre list to cover the major book genres:
`noir, mystery, thriller, horror, sci-fi, fantasy, romance, comedy, drama, literary, historical, adventure, young-adult, memoir, poetry`.
- Update `StoryTag` union in `src/lib/mock-stories.ts` to include all new ids, and add the new ids to the discovery `TAGS` list in `src/routes/index.tsx` so filtering still works.

## 2. Step 2 — cover

Fix mechanics + behavior:

- **No auto-generate.** Remove the `useEffect`/`triggeredRef` that fires `generateCover()` on entering step 1. Show the art-direction textarea and a primary "generate cover" button as the initial state.
- Generation pulls from: `title`, `tagline`, `openingBeat` (the "epoch"), selected `tags`, and the user's extra `coverPrompt`. All five are sent in the POST body.
- **Genre-aware style** in `src/routes/api/generate-cover.ts`:
  - If tags intersect `{romance, comedy, drama}` → "hollywood rom-com / contemporary book-cover style: warm cinematic lighting, painterly portrait composition, soft palette, movie-poster framing."
  - If tags intersect `{horror, sci-fi, fantasy, noir, thriller, mystery, adventure}` → existing manga/anime/marvel-style prompt.
  - Else → neutral literary/illustrated cover.
  Body type accepts `tags: string[]`; prompt builder chooses the style block.
- Layout (only show after a preview exists):
  - Cover preview centered.
  - **Regenerate (pro)** button directly under the cover, with the `pro` badge (same pattern as `CoverPickerDialog`); on click show "regenerate is a pro feature — coming soon."
  - **Use this cover** moves to the bottom-right of the screen, replacing the empty `<span />` slot in the sticky action bar. Saving via `useThisCover()` then advances to step 3.
- **Stable step navigation fix.** Today step 1's bottom bar shows only a `← back` link with no forward CTA, so clicking back drops you to step 0 and re-entering may feel like a reset. Changes:
  - Bottom-left becomes `← back to pitch` on step 1, `← back` on step 2, `cancel` on step 0.
  - Once `coverUrl` is set, the rail/step indicator marks step 1 as `done`; if the user returns to step 1, show the saved cover with a small "replace cover" link instead of regenerating.
  - Remove `triggeredRef` (no longer needed); `coverPreview` persists across step revisits.

## 3. Step 3 — cadence & launch

- Rename launch CTA to **"open season one"** (replace `open the season`). Keep the `Sparkles` icon and pending state ("opening season one…").
- **Co-authors input (basic workflow):** replace the disabled placeholder with a real input.
  - Local state `coAuthors: string[]`. User types `@handle` (or comma/space separated), parsed to lowercase handles starting with `@`, max 5.
  - Render entered handles as removable pills above the input.
  - Helper text: "they'll get an invite to co-write when the season opens."
  - Pass `coAuthors` through `createMut` payload; on the server side, persist if a column exists, otherwise drop with a TODO comment (no DB migration in this plan — invitations remain a follow-up). The UI is the user-visible workflow they asked for.
- **Summary card shows the cover.** In the "ready to open" card, render a small 48×64 rounded thumbnail of `coverUrl` (fallback: gradient swatch) to the left of the title + first-round line, in a two-column flex.

## 4. Right-rail live preview (desktop)

No structural change; it already shows the cover. Confirm the rail thumbnail picks up `coverUrl` after step 2 (it does).

## Out of scope

- Real co-author invitations / notifications / DB schema changes.
- Pro tier / paid regeneration backend.
- Discovery page redesign beyond extending the `TAGS` array.