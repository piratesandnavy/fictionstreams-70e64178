# Authors archive their stories

Add a soft-archive flow so authors can hide a story from public surfaces without losing data or affecting bettors.

## Behavior

- Each story gets an `archived_at` timestamp (NULL = active, set = archived).
- Only the author sees archived stories — everywhere else (home, search, sitemap, profile public view, story page for non-authors) treats archived stories as if they don't exist (404 for non-authors).
- Archive action lives on the author's profile page (`/u/$handle`, the "stories you steward" list) as a small menu per row: **Archive** when active, **Unarchive** when archived.
- Archive is blocked when the story has any `stakes` with `status = 'pending'`. Toast explains: "Resolve pending rounds before archiving."
- Archive/unarchive is reversible at any time. No data is deleted. No hard-delete option for now.

## Technical details

### Migration
- `ALTER TABLE public.stories ADD COLUMN archived_at timestamptz`.
- Index `idx_stories_archived_at` partial on `archived_at IS NULL` for fast public filtering.
- No RLS change needed — public read stays open; visibility is enforced in server fns (single source of truth, also covers sitemap).

### Server functions (`src/lib/stories.functions.ts` + new entries)
- New `archiveStoryFn({ storyId, archived })` with `requireSupabaseAuth`:
  - Verify caller is `author_id`.
  - When archiving: check `SELECT 1 FROM stakes WHERE story_id=$1 AND status='pending' LIMIT 1`; throw if found.
  - Update `archived_at = archived ? now() : null`.
- `listStoriesFn`, `getStoryFn` (and the public list used by `sitemap.xml.ts` and search): add `.is('archived_at', null)`.
- `getStoryFn` for archived story: return null unless `userId === author_id` (so author can still open it from their profile).
- `author.functions.ts` `getAuthorDashboard`: include `archived_at` in the stories select so the UI can render badge + action.

### UI
- `src/routes/u.$handle.tsx` "stories you steward" rows: add a small overflow menu (existing shadcn `DropdownMenu`) with Archive/Unarchive. Show muted "archived" chip next to status when archived. Action calls the server fn via `useServerFn` + `useMutation`, invalidates the dashboard query, toasts success/error.
- `s.$storyId.index.tsx` / `s.$storyId.read.tsx`: when the loader returns an archived story and viewer is the author, render a thin top banner "This story is archived — only you can see it. [Unarchive]".

### Out of scope
- Hard delete, bulk actions, scheduled auto-archive, notifications to followers, archiving individual seasons/branches.
