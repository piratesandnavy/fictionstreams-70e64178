
## 1. Reader (desktop) — remove side rails
In `src/components/fs/DesktopShell.tsx`, drop the left/right side columns (ContributorsRail / Leaderboard etc.) on the story read view and center the main column. Keep top bar + composer. Mobile unchanged.

## 2. "Vote now" section — only when actionable
In the home / story-index "vote now" carousel (likely `PendingBranchesCarousel` + the home rail), filter the source list to entries that are:
- status === open for voting, AND
- have ≥1 selectable option the current user can vote on.

If the filtered list is empty, do not render the section header at all (no "no open votes" placeholder).

## 3. Create flow — cover generation
- `src/routes/api/generate-cover.ts`: include the story `title` in the prompt, instructing the model to render the title as legible typography baked into the artwork (top or bottom, genre-appropriate).
- `CoverPickerDialog` / create-page cover preview: remove the overlaid title text on the card.
- Move the tagline from below the card to directly under where the title used to sit (above/inside the card area on the create page).

## 4. Cover screen — style pills
On the AI tab of the cover step, add a horizontal pill row above "art direction": Manga, Marvel, Anime, Noir, Watercolor, Photoreal, Pixel, Storybook. Single-select; chosen style is appended to the generation prompt and passed as a `style` field to `/api/generate-cover`.

## 5. Create page — vertical space / bottom buttons visible
On mobile the Pitch and Cover screens push the action bar below the fold.
- Reduce vertical spacing in `src/routes/create.tsx` (section gaps, opening-epoch textarea min-height, top padding).
- Make the bottom "next / generate cover / back to pitch" bar `sticky bottom-0` with a subtle background so it's always visible.
- On the Cover step, collapse the empty area when no preview yet (don't reserve full-height placeholder).

## 6. Dictation mic button styling
In `src/components/fs/DictateButton.tsx`:
- Remove the ring/border (no `border`, no `rounded-full ring`).
- Idle: ghost icon only.
- Active (listening): solid red background (`bg-red-600 text-white`) with subtle pulse, no border.

## 7. Dissolve transition consistency
Wrap remaining top-level routes in `<SoftDissolve>` so every page-level navigation uses the same transition: `src/routes/index.tsx` (home), `s.$storyId.read.tsx`, `search.tsx`, `invite.$token.tsx`, `reset-password.tsx`. BackButton already triggers `exit()`; ensure any in-app `<Link>` that leaves a SoftDissolve-wrapped page also runs exit (extend BackButton's logic into a tiny `useDissolveNavigate` helper and use it on primary nav links / TopBar logo).

## Files touched
- `src/components/fs/DesktopShell.tsx`
- `src/components/fs/PendingBranchesCarousel.tsx` (+ home rail consumer)
- `src/routes/create.tsx`
- `src/components/fs/CoverPickerDialog.tsx`
- `src/routes/api/generate-cover.ts`
- `src/components/fs/DictateButton.tsx`
- `src/components/fs/SoftDissolve.tsx` (export `useDissolveNavigate`)
- `src/routes/index.tsx`, `s.$storyId.read.tsx`, `search.tsx`, `invite.$token.tsx`, `reset-password.tsx`

No backend/schema changes.
