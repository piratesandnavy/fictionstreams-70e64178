# Why pages load slow and re-fetch twice

Two independent bugs compound on every navigation:

## 1. React Query has no `staleTime` → every nav refetches

`src/router.tsx` creates a bare `new QueryClient()` (no defaults) AND sets `defaultPreloadStaleTime: 0`. Combined effect:

- Default React Query `staleTime` is `0`, so every cached query is stale the moment it lands.
- Hover-preload fetches the data, then click navigation runs the loader's `ensureQueryData` again because the cache is already stale → **two fetches per navigation**.
- Same applies to plain `useQuery` mounts (e.g. `talliesQuery`, `getAuthorProfileFn`, `getAuthorRankFn` on `/u/$handle`).

## 2. Auth init fires `loadProfile` twice

In `src/components/fs/FsUiContext.tsx` the auth-hydration effect does both:

```
supabase.auth.getSession().then(... loadProfile(...))           // call #1
supabase.auth.onAuthStateChange((_e, session) => loadProfile(...)) // call #2 on INITIAL_SESSION
```

Supabase fires an `INITIAL_SESSION` event right after `getSession()` resolves, so `loadProfile` runs twice on every cold load. Each `loadProfile` calls `fetchProfile` + `fetchSocial` (and sometimes `upsertProfile`) — 4–6 server-fn round-trips before the UI settles, and `setUser`/`setNotifs`/`setFollowing` fire twice, re-rendering every consumer (TopBar, NotificationsBell, every page using `useFsUi`). A second `getSession()` + `onAuthStateChange` pair lower in the same effect re-subscribes the realtime notif channel for the same reason.

There is no infinite loop, but the user-perceived "page loads then loads again" is real: it's the second auth pass re-rendering the tree just after the first paint, on top of React Query's double-fetch.

# Fix

### A. Configure `QueryClient` defaults (`src/router.tsx`)

```ts
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,         // 1 min — nav within a minute uses cache
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
    },
  },
});
```

Keep `defaultPreloadStaleTime: 0` — that's the documented pattern when Query owns freshness.

### B. De-dupe auth init in `FsUiContext.tsx`

- Drop the `supabase.auth.getSession().then(...)` block at the top of the effect. Let `onAuthStateChange` (which fires `INITIAL_SESSION` synchronously after subscribe) be the single source of truth; set `authReady = true` inside that callback on the first event.
- Same fix for the second `getSession()` block that attaches `notifChannel`: only attach/detach from the existing `onAuthStateChange` listener (merge the two listeners into one).
- Guard `loadProfile` against being run twice for the same `session.user.id` within the same mount (track last-loaded id in a ref) so a benign `TOKEN_REFRESHED` event doesn't re-hit the server.

### C. Per-query overrides stay as-is

`talliesQuery` already sets its own `staleTime: 5_000` + `refetchInterval: 10_000` — that's intentional for live tallies and is unaffected by the global default.

# Out of scope

- No changes to RLS, server fns, or loaders themselves.
- No change to the realtime channel logic beyond merging it into the single auth listener.
- No change to route files other than the two above.

# Expected result

- One fetch per page on cold nav, zero fetches on warm nav within 60s.
- Auth-dependent UI (TopBar, bell, profile) paints once, not twice.
- `/s/$storyId` ↔ `/` ↔ `/u/$handle` switching feels instant after the first visit.
