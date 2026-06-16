# Auth hardening — minimum UI/UX footprint

Goal: fix the real gaps from the review without introducing a new `/auth` page, new dialogs, or visible flow changes. Every item below is either invisible to the user or replaces an existing rough edge with a cleaner version of the same surface.

## What changes (and what doesn't)

No new routes. No new top-level UI. `SignInDialog` and `StepInvite` stay as the entry points. The only visible deltas are: a "check your inbox" state inside the existing dialog, a one-line handle prompt reusing existing dialog chrome, and swapping a native `confirm()` for the existing AlertDialog.

## Items

### 1. Preserve location across OAuth + magic-link round-trips  *(invisible)*
- In `SignInDialog` and `StepInvite`, change `redirect_uri: window.location.origin` → `window.location.href` for `lovable.auth.signInWithOAuth("google", …)`.
- For email magic link, pass `emailRedirectTo: window.location.href`.
- For `signUp`, pass `emailRedirectTo: window.location.origin + location.pathname + location.search`.
- Result: a user signing in from `/create`, `/s/jfk/read`, or `/invite/$token` lands back on that same URL. Fixes invite-token loss too — no extra param plumbing needed.

### 2. Email-confirmation state in the existing dialog  *(tiny visible change, same dialog)*
- In `SignInDialog.emailAuth`, after `signUp` check `data.session`. If `null`, swap the dialog's inner content to a "Check your inbox to confirm — we sent a link to {email}" panel with a "Resend" button (calls `resend({ type: 'signup', email })`). No toast-and-close.
- Same component, no new route, no new modal.

### 3. `/reset-password` race fix  *(invisible)*
- Replace the one-shot `getSession()` in `useEffect` with an `onAuthStateChange` subscription that resolves on `PASSWORD_RECOVERY` or an existing session; only show "link no longer valid" after a short timeout with no event.

### 4. First-run handle claim  *(reuses existing dialog)*
- After a successful first sign-in, if `profiles.handle IS NULL`, open a single-field "Claim your @handle" step inside the existing `SignInDialog` shell (or `StepInvite` if intro flow is active) before closing it. Validates against the existing `validate_handle` trigger; one input + Save. No new page.
- Profile URL `/u/@you` becomes meaningful immediately.

### 5. Sign-out hygiene  *(invisible)*
- In `FsUiContext.signOut()`: cancel realtime channel → `supabase.auth.signOut()` → clear local user state → `router.navigate({ to: "/", replace: true })`. Order matters; today it just clears state.
- Replace the native `confirm("sign out?")` on the profile page with the existing `AlertDialog` primitive — same wording, consistent styling.

### 6. OAuth error surfacing  *(invisible unless an error happens)*
- In root route effect, parse `window.location.hash` for `error=` / `error_description=` once on mount; if present, `toast.error(...)` and strip the hash. Today silent failures land on `/`.

### 7. Security knobs  *(no UI)*
- Enable `password_hibp_enabled: true` via `configure_auth`.
- Add a min-length=8 check on the signup password input (reset-password already enforces this). Inline helper text under the field, no new layout.

### 8. De-dupe auth UI  *(internal refactor, no UX change)*
- Extract the Google/email/magic-link buttons into one `<AuthMethods />` used by both `SignInDialog` and `StepInvite`. Pixel-identical output. Makes items 1, 2, 7 a single edit instead of two.

## Explicitly NOT doing (deferred)
- No `/auth` route, no `_authenticated/` layout migration, no `?redirect=` query plumbing — item 1 covers the same need with one line.
- No account hygiene UI (delete account, change email, sessions list).
- No invite-token rewrite — item 1 fixes it incidentally.

## Order of work
1. Extract `<AuthMethods />` (item 8).
2. Items 1, 2, 7 inside `<AuthMethods />` and `SignInDialog`.
3. Item 3 (`reset-password.tsx`).
4. Item 5 (`FsUiContext` + profile page AlertDialog swap).
5. Item 4 (handle-claim step, reusing dialog).
6. Item 6 (root OAuth error parser).

Each step is independently shippable; nothing in the list requires a routing change or a new page.

## Files touched
- `src/components/fs/SignInDialog.tsx`
- `src/components/fs/intro/StepInvite.tsx`
- new `src/components/fs/auth/AuthMethods.tsx`
- `src/components/fs/FsUiContext.tsx`
- `src/routes/reset-password.tsx`
- `src/routes/__root.tsx` (hash error parse only)
- `src/routes/u.$handle.tsx` (AlertDialog swap)
- one `configure_auth` call (no file)
