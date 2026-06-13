## Goal

Add a horizontal "Continue reading" rail to the main page, listed under the existing "vote now" and "trending" rails (and above "for you"). It surfaces stories the current user has bookmarked or is actively participating in (authored a branch in, or staked on).

## Behavior

- **Signed-in users**: fetch a per-user list of story IDs from three sources, union them, then render the stories already loaded in the discovery query (no extra story fetch):
  1. `reader_bookmarks` (cross-device bookmarks)
  2. `branches` where `author_id = me` (user wrote in the story)
  3. `stakes` where `user_id = me` (user has stake in the story)
- **Signed-out users**: scan `localStorage` for `fs_bookmark_*` keys (the existing per-story client bookmark) and match against loaded stories. Rendered after mount to avoid hydration mismatches.
- Sort: most recent activity first (max of bookmark `updated_at`, latest branch `created_at`, latest stake `created_at`). Cap at ~8 items.
- Clicking an item routes to `/s/$storyId/read` if the story has canonical beats, otherwise `/s/$storyId`. If a bookmark exists, show a small "beat n/total" pill (reusing the existing bookmark badge style).
- Empty list → rail is hidden entirely (no empty state).

## Placement

In `src/routes/index.tsx`:
- **Mobile rails block** (currently `vote now` → `trending` → `for you`): insert "continue reading" between `trending` and `for you`.
- **Desktop right rail** (`RailSection`): same insertion order — `vote now`, `trending`, `continue reading`, `for you`.

Title styling and icon follow existing rails (use `BookmarkCheck` icon, `accent` tint when items exist).

## Technical

### New server function

`src/lib/reader.functions.ts` — append:

```ts
export const listContinueReadingFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Array<{ storyId: string; lastAt: string; branchId: string | null }>> => {
    const { supabase, userId } = context;
    const [bm, br, st] = await Promise.all([
      supabase.from("reader_bookmarks").select("story_id, branch_id, updated_at").eq("user_id", userId),
      supabase.from("branches").select("story_id, created_at").eq("author_id", userId).order("created_at", { ascending: false }).limit(50),
      supabase.from("stakes").select("story_id, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(50),
    ]);
    // union by story_id keeping max(lastAt) and bookmark branch_id if present
    // return sorted desc by lastAt, capped to 12
  });
```

Auth-only; safe to call from a client component via `useServerFn` + `useQuery` (skip when `!user`). Not called from the route loader (public route, no SSR token).

### Home page changes (`src/routes/index.tsx`)

- Add `useQuery({ queryKey: ["continue-reading", user?.id], queryFn: ..., enabled: !!user })`.
- For signed-out case, compute a `localStorage`-derived list inside a `useEffect` (post-mount) keyed by the loaded stories.
- Build `continueReading: Story[]` by mapping returned IDs onto the already-loaded `stories` array (so no extra fetch). Annotate items with optional `bookmarkBranchId` for the pill.
- New `<Rail>` (mobile) and `<RailSection>`/`RailList` (desktop) entry — reusing existing components. Add a `continueReading` prop path to `RailList` so it can render the bookmark pill when present.

No DB schema changes. No new policies (existing `reader_bookmarks`, `branches`, `stakes` policies already allow user to read their own rows). No new dependencies.

## Files touched

- `src/lib/reader.functions.ts` — add `listContinueReadingFn`.
- `src/routes/index.tsx` — fetch + render the new rail in mobile and desktop layouts.
