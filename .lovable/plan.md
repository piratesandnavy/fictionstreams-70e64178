All purely UI/presentation work — no schema or business-logic changes.

## 1. Confirm-before-sign-out modal
`src/routes/index.tsx`: replace the direct `signOut()` call on the `LogOut` button with a local `confirmOpen` state that opens a small AlertDialog ("sign out? you can sign back in any time."). Confirm calls `signOut()`. Cancel closes. Sign-in button stays one-tap (no confirm).

## 2. Stop auto-focus on "propose a branch"
`src/components/fs/ComposerDialog.tsx`: remove `autoFocus` from the textarea (line 169) and from the reply input in `BranchNotes.tsx`'s draft input. Keyboard appears only after user taps the textbox. Restore-draft button and other controls remain.

## 3. Cover image picker on story creation
`src/routes/create.tsx`:
- Make the live preview card (lines 171–200) clickable → opens a new `CoverPickerDialog`.
- Add small "tap cover to change" hint overlay on hover/tap.
- Track `coverUrl: string | null` in component state; render it as `<img>` over the gradient when set.
- New file `src/components/fs/CoverPickerDialog.tsx`: shadcn Dialog with three tabs (shadcn Tabs):
  - **gallery** — grid of the 5 covers in `src/assets/covers/*.asset.json`, click to select.
  - **upload** — drag/drop + file input. On select, upload to a new public `story-covers` Supabase bucket under `${userId}/${uuid}.${ext}`; show preview + progress. Returns public URL.
  - **ai generate** — UI only: prompt textarea, "generate" button, disabled state with "coming soon" badge. No backend wiring.
- Wire `coverUrl` into `createStoryFn` call (extend its `inputValidator` with optional `coverUrl: z.string().url().max(500).optional()` and insert into `stories.cover_url`). Column already exists.

Storage needs: create public bucket `story-covers` (5 MB max, image/* only) via storage tool, plus a storage.objects policy allowing authenticated users to insert into their own `${auth.uid()}/...` prefix and public read.

## 4. Distinguish pending-branches box from "your position" box
Both currently use `ring-accent/30 bg-accent/5`. Change `YourPosition.tsx` to a warmer, distinct treatment: `ring-1 ring-foreground/15 bg-foreground/[0.04]` with a left accent bar (`border-l-2 border-accent pl-3`) so it reads as "mine" without competing with trending proposals. Update the "no position" empty state to match (subtle, no accent).

## 5. Accumulate repeat stakes on the same branch in "your position"
`src/components/fs/YourPosition.tsx`: group `positions` by `branchId` before rendering. Sum `amount` per group, count entries. Render one row per branch with `staked {sum} ★ · ×N stakes` badge when `N > 1`. Keep the projected payout math on the summed amount. No change to ledger storage — purely a display roll-up.

## 6. Share button under each canonical branch
`src/components/fs/CanonicalBranch.tsx`: add a `Share2` icon button next to the existing "note" button, same pill styling. On click:
- Build URL: `${origin}/s/${storyId}/read#branch-${branch.id}`.
- If `navigator.share` exists → call it with `{ title: 'fictionstreams', text: first ~80 chars of branch.text + '…', url }`. Else copy URL to clipboard and toast "link copied".
- Add `id={`branch-${branch.id}`}` to the article wrapper so the anchor scrolls into view.
- In `src/routes/s.$storyId.read.tsx` (reader route) add a small `useEffect` that scrolls to `location.hash` on mount and briefly highlights the targeted branch (1.5s ring pulse via a `data-highlight` class in styles.css).

## 7. Small extra cosmetic polish (cheap wins, all CSS/markup only)
- **Active stake button feedback**: in `ComposerDialog`, the active stake chip already uses `bg-accent/15` — add `ring-accent` (currently `ring-accent/40`) and bold tabular nums for clearer "selected" state.
- **Disabled CTA cursor**: add `cursor-not-allowed` to the disabled "next →" and "propose" buttons (currently only on stake chips).
- **Composer dialog scroll lock on mobile**: add `max-h-[85dvh] overflow-y-auto` to the DialogContent so long content scrolls inside the sheet instead of pushing the viewport.
- **Sign-out icon tooltip**: already has `title`; add the same to the new confirm modal's destructive button (`title="really sign out"`).
- **Trim toast noise**: the "staked X ★ on author's beat" notification + toast both fire on every stake — keep the toast, drop the duplicate `addNotification` call in `PendingProposal.stake` (already noisy; settle/win notifications still fire from server).

## Technical notes
- New migration: create `story-covers` storage bucket (public) + insert/select RLS on `storage.objects` scoped to `bucket_id = 'story-covers' AND (storage.foldername(name))[1] = auth.uid()::text` for insert/delete, public select for read.
- `createStoryFn`: extend zod schema with `coverUrl` (optional), pass into insert as `cover_url`.
- Branch anchor IDs are stable (DB ids) so deep links survive across reloads.
- No changes to wallet ledger, settlement logic, or stake placement — point 5 is display-only.

## Files touched
- `src/routes/index.tsx` — sign-out confirm
- `src/components/fs/ComposerDialog.tsx` — remove autoFocus, scroll lock, active stake style
- `src/components/fs/BranchNotes.tsx` — remove autoFocus on reply input
- `src/routes/create.tsx` — cover picker integration, pass coverUrl
- `src/components/fs/CoverPickerDialog.tsx` — new
- `src/components/fs/YourPosition.tsx` — new color, group-by-branch
- `src/components/fs/CanonicalBranch.tsx` — Share button, anchor id
- `src/routes/s.$storyId.read.tsx` — scroll/highlight on hash
- `src/components/fs/PendingProposal.tsx` — drop duplicate notification
- `src/lib/story.functions.ts` — accept coverUrl
- `src/styles.css` — `data-highlight` keyframe
- supabase migration — storage bucket + policies
