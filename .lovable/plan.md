Add an icon-only auth toggle button to the home page header, immediately to the right of the help (`?`) icon in `src/routes/index.tsx`.

Behavior:
- When signed out: shows a `LogIn` icon, `aria-label="sign in"`, calls `openSignIn()` from `useFsUi`.
- When signed in: shows a `LogOut` icon, `aria-label="sign out"`, calls `signOut()` from `useFsUi` (already implemented — clears Supabase session and local state).

Styling: matches sibling icon buttons (`p-1.5 rounded-full hover:bg-foreground/5 text-foreground/60 hover:text-foreground transition-colors`, `size-4` icon). Only on the home page header (not the in-story `TopBar`, which already has a sign-in pill + wallet).

Files:
- `src/routes/index.tsx` — extend the lucide import to include `LogIn, LogOut`; pull `signOut, openSignIn` from `useFsUi()`; add the conditional button after the HelpCircle button.