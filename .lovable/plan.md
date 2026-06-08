# Story creation, layout, formatting, and reactions

## 1. /create — restructure into 3 steps

`src/routes/create.tsx`. Rewrite the step model only — keep all existing logic.

- **Step 1 — the pitch**: title, tagline, genres, and the **opening epoch** textarea (currently step 2's "the opening beat"). Validation: title+tagline+tags AND opening epoch length 10–280.
- **Step 2 — the cover**: move the cover preview card and gradient picker here, plus the `CoverPickerDialog` trigger. Remove the cover preview from the top of step 1.
- **Step 3 — cadence & launch**: existing cadence picker + ready-to-open summary. Add a "co-authors" section beneath cadence with a disabled input + "coming soon — invite collaborators by @handle after launch" caption (UI only, no backend).

`STEPS` becomes `["the pitch", "cover", "cadence & launch"]`. Step labels in the mini map update accordingly. Use "opening epoch" wording in the step-1 field label.

## 2. Remove redundant "propose a branch" above pending

`src/routes/s.$storyId.index.tsx` lines 317–325 — delete the dashed button block. The duplicate inside the pending section (added last turn) stays.

## 3. "Beat" → "epoch" only for the opening one

Only rename the user-facing label of the **first/opening** beat. Touch points:

- `src/routes/create.tsx` — field label "the opening beat" → "the opening epoch", hint copy, tip copy.
- No other "beat" copy changes. Database column names, types, and existing UI labels ("beats", "1 backer", etc.) stay.

## 4. Markdown bold rendering for branch text

`**ATTIC?!**` currently renders literally. The `parseInline` helper in `src/components/fs/ComposerDialog.tsx` (lines 15–35) already handles `**bold**` / `*italic*` / `_italic_`.

- Extract that helper into `src/lib/inline-md.tsx` as `renderInline(text: string): ReactNode`.
- Update `ComposerDialog.tsx` to import from the new module.
- Use `renderInline(proposal.text)` in `src/components/fs/PendingProposal.tsx` line 104.
- Use `renderInline(branch.text)` in `src/components/fs/CanonicalBranch.tsx` line 64 (this preserves the existing snippet logic at line 21 — snippet stays plain-string for length math, full text renders via `renderInline`).
- Read mode (`s.$storyId.read.tsx` line ~560 uses `<BeatText>` for highlight overlay): leave as-is; highlight segmentation depends on offsets matching plain text. Bold inside read-mode beats is out of scope (the screenshot issue is the pending card).

## 5. Reactions per beat in read mode

`src/routes/s.$storyId.read.tsx` already reveals "— author, N ★" when a beat is tapped (line 576–580). Append the existing `<BranchReactions />` component (`src/components/fs/BranchReactions.tsx`) inline beneath that reveal so taps surface chills / gasp / perfect / dark with counts.

- Render as a new line: `revealed === b.id && <span className="block mt-1.5"><BranchReactions /></span>`.
- Keep current state — guests can tap (component uses local state). No backend wiring this turn; reactions are ephemeral like the existing `BranchReactions` on alternates.

## Out of scope
- Persisting per-beat reactions to the database.
- Co-author backend (tables, invites, notifications).
- Bold/italic inside the read-mode reader with highlight overlay.
- Renaming "beat" anywhere besides the opening-epoch field in /create.
