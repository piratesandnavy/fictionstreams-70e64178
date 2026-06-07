# Authors can change cover image

Add a "change cover" action for authors on each of their stories, reusing the existing `CoverPickerDialog` (gallery + AI generator + upload-to-storage flow).

## Where it lives

On `/u/$handle` ("stories you steward" rows): extend the existing per-story `DropdownMenu` (next to Archive/Unarchive) with a **Change cover** item. Selecting it opens `CoverPickerDialog` scoped to that story.

No new UI on the story page itself — keep author actions consolidated on the dashboard.

## Behavior

- Picking a gallery image, generating + saving an AI image, or removing the cover all call a new `updateStoryCoverFn` with `{ storyId, coverUrl: string | null }`.
- On success: toast "cover updated", invalidate the dashboard query so the new thumbnail shows immediately.
- Only the `author_id` can update; enforced server-side.
- No restriction tied to round/stake state — cover is presentation, not betting data.

## Technical details

### Server fn — `src/lib/stories.functions.ts`

New `updateStoryCoverFn` with `requireSupabaseAuth`:
- Zod validate `storyId` (string 1-120) and `coverUrl` (`z.string().url().max(500).nullable()`).
- Load `stories` row, verify `author_id === context.userId`, else throw.
- `UPDATE stories SET cover_url = $1 WHERE id = $2`.
- Return `{ ok: true, coverUrl }`.

Uses the same lazy `await import("@/integrations/supabase/client.server")` pattern as `archiveStoryFn`.

### UI — `src/routes/u.$handle.tsx`

- Add `CoverPickerDialog` import; track `coverEditFor: string | null` state for which story's picker is open.
- New dropdown item "change cover" sets `coverEditFor = story.id`.
- Render a single `<CoverPickerDialog>` controlled by `coverEditFor`, passing the current story's `title`, `tagline`, `cover` (for AI context + active swatch).
- `onPick(url)` runs `useMutation` calling `updateStoryCoverFn`, invalidates the dashboard query, toasts, closes dialog.

### Out of scope

- Changing cover from the story page or reader view.
- Bulk re-cover, cover history, cropping, custom upload UI (uploads tab in the picker is already a "coming soon" placeholder — unchanged).
- Notifying followers about cover changes.
