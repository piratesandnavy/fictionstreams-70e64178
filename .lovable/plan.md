Add user identity + a "go to profile" action to the sign-out confirmation modal so it doubles as a quick account snapshot.

## What changes

In `src/routes/index.tsx`, inside the existing `AlertDialog` (lines 169–190):

1. Prepend a small identity row above the title:
   - Round avatar: `size-10 rounded-full` using the user's `hue` (e.g. `bg-amber-200`) with the handle's first letter centered, serif, lowercase (matches existing `AuthorLink`/avatar convention used elsewhere).
   - To the right: `user.handle` (e.g. `@you`) in small lowercase text + a faint "signed in" label underneath.

2. Keep the existing title ("sign out?") and description, but tighten spacing so the identity row reads as the header.

3. Add a secondary "go to profile" `<Link to="/u/$handle" params={{ handle: user.handle }}>` rendered between the description and the footer:
   - Full-width pill, ghost style: `ring-1 ring-foreground/15 rounded-full py-2 text-[12px] lowercase hover:bg-foreground/5`.
   - `onClick={() => setSignOutOpen(false)}` so the modal closes when navigating.

4. Footer stays the same: `cancel` + `sign out`.

5. Guard the new block with `{user && (...)}` so the modal still renders cleanly if `user` is briefly null while signing out.

No new files, no design tokens, no backend changes. Only `src/routes/index.tsx` is edited.

## ASCII sketch

```text
┌──────────────────────────────────┐
│  ◯  @you                         │
│      signed in                   │
│                                  │
│  sign out?                       │
│  you can sign back in any time…  │
│                                  │
│  [   go to profile           ]   │
│                                  │
│              cancel  [ sign out ]│
└──────────────────────────────────┘
```
