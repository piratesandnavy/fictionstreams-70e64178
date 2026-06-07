## Plan

1. **Restore the route shape for story pages**
   - Replace the current `s.$storyId.index.tsx` route with a normal `/s/$storyId` leaf route.
   - Remove the trailing-slash route id (`/s/$storyId/`), which is likely causing the router to hydrate with only the root match and show the 404.

2. **Avoid parent/child shadowing**
   - Move the reader from `s.$storyId.read.tsx` to a nested route file under a real parent folder shape if needed, so `/s/$storyId` and `/s/$storyId/read` are both valid without the story page swallowing the reader.
   - If a parent route is required by the router, make it render `<Outlet />` only, and keep the full story UI in the index leaf.

3. **Regenerate/refresh route registration properly**
   - Do not manually edit `routeTree.gen.ts`; let the route plugin regenerate it from the route files.
   - Restart the dev server only if the route plugin stays stale after the file move.

4. **Verify the fix**
   - Open `/s/symphonie-7eme/read` in preview and confirm the actual reader UI appears.
   - Open `/s/symphonie-7eme` and confirm the normal story page still works.
   - Check console/runtime errors for the SPA hydration invariant.