
## Scope

Nine additions on top of the current prototype. Mock data only, no backend. Same parchment language — Instrument Serif + Inter, lowercase, existing tokens.

This introduces routing for the first time. Current `/` becomes the story view; a new `/` becomes discovery. The current single-story view moves to `/s/$storyId`.

---

## Routing changes

- `src/routes/index.tsx` → **discovery feed** (`/`).
- `src/routes/s.$storyId.tsx` → **story view** (currently the only view). Loads story from `mock-stories.ts` by id; defaults to `the-neon-drift`.
- `src/routes/s.$storyId.read.tsx` → **reader mode** for that story.
- `src/routes/u.$handle.tsx` → **profile page** (own profile when matches signed-in user; otherwise read-only — same data shape as AuthorSheet).
- `src/routes/search.tsx` → **search** across stories, branches, authors.

All link via TanStack `Link` with `params`, no string interpolation.

---

## 1. Reader mode (`/s/$storyId/read`)

Strip all UI chrome. Render canonical as continuous prose.

- Top: tiny back chevron + story title (Instrument Serif sm).
- Body: canonical branches concatenated into paragraphs. High-weight branches = new paragraph + drop cap (`first-letter` Tailwind utilities). Mid/low = inline continuation within current paragraph.
- Chapter break (subtle `· · ·` divider) whenever a high-weight branch follows another high-weight one.
- No vote UI, no proposals, no author chips visible. Tap any paragraph → small inline footnote reveals author handle and stakes.
- Bottom: "back to live" button → returns to `/s/$storyId`.
- Toggle button in TopBar: `read` icon (Lucide `BookOpen`) — navigates to `/s/$storyId/read`.

## 2. Discovery feed (`/`)

New home. Lists multiple stories.

- Hero row: tagline ("collaborative micro-fiction. 280 chars at a time.") + search icon → `/search`.
- Filter pills: `live` · `ending soon` · `new` · `ended`.
- Story cards (vertical stack, mobile-first):
  - Cover gradient block (aspect-video, distinct per story).
  - Story title (Instrument Serif xl, lowercase) + tagline.
  - Live-pulse dot if active + current beat preview (first 80 chars of last canonical, italic, foreground/55).
  - Stats row: contributors · stakes · seasons.
  - Tap → `/s/$storyId`.
- Data: `src/lib/mock-stories.ts` exports 5 stories incl. `the-neon-drift`. Each has `id`, `title`, `tagline`, `gradient`, `currentBeat`, `status`, `contributors`, `stakes`, `seasonsCount`.

## 3. Notifications

Bell icon in `TopBar` next to wallet pill. Tap → Radix Popover (or reuse Sheet on mobile) with a list.

- Mock notifications: `branch_won`, `reply`, `closing_soon`, `new_season`, `author_followed`.
- Each row: small colored dot (per type), one-line text with bolded actor handle (`AuthorLink`), relative time. Tap → routes appropriately (story, profile, etc.).
- Unread badge count on bell (red dot if `> 0`).
- Data: `src/lib/mock-notifications.ts`. Mark-all-read clears badge (local state).

## 4. Beat tag filter

Make every `#beat` chip a button. Click → sets active beat filter (URL search param `?beat=twist` on the story route).

- Story view: when filter is active, canonical dims branches whose latest alternate or own beat doesn't match (we'll add an optional `beat` to `Branch`); pending proposals filter to matching beat only.
- Active filter shows as a removable chip below TopBar: `#twist ×`.
- Implementation: extend `Branch` with optional `beat`. Use `Route.useSearch()` with a tiny validator.

## 5. Reactions on canonical

Below each `CanonicalBranch` (after the meta row, replacing/augmenting nothing critical): a 4-emoji-like reaction row using text labels (no emoji per minimal aesthetic):

- `chills` · `gasp` · `perfect` · `dark`.
- Pill style: ring on hover, fills on tap, count increments + small pulse. Local state per branch.
- Counts seeded in mock data per branch (small numbers, 0–40).

## 6. Comments / margin notes

Add a `note` button next to reactions on each canonical branch. Tap → expands an inline thread:

- 1–3 mock notes (handle + 1-line text + tiny timestamp).
- Composer row at the bottom of the thread: small input + `post` button (mock — prepends to local state).
- Notes use AuthorLink for handles.
- Data: extend `Branch` with `notes?: { id, author, text, when }[]`. Component: `src/components/fs/BranchNotes.tsx`.

## 7. Sign-in + profile page

Replace hardcoded `@you` with a tiny mock auth.

- `FsUiContext` gains `user: { handle, hue } | null`, `signIn(handle)`, `signOut()`. Persisted to `localStorage.fs_user`.
- TopBar wallet pill: if signed out, shows `sign in` text button instead of `1,240 ★`; tap opens `SignInDialog` (Radix Dialog) — picks a handle from a small list (mira / nyx / new user) — mock only.
- `/u/$handle` route: header same shape as `AuthorSheet` (avatar, bio, stats, accepted branches). If matches signed-in user, shows edit-bio button (opens a small Sheet with a textarea, saves to local state — mock).
- AuthorLink now also navigates to `/u/$handle` on cmd/ctrl click; default click still opens the sheet (preview). Optional: long-press → profile. Keep simple: sheet has a "view full profile →" link to the route.

## 8. Empty + loading states

- `/s/$storyId/read` while computing layout: skeleton paragraphs (3 bars, parchment-tinted).
- Discovery filter that matches nothing: centered `nothing here yet.` with a soft icon.
- Story with no proposals (post-close moment before re-seed): "voting closed. new round opens in 03:59." card replaces pending list.
- Upcoming season with no submissions: dashed empty card "be the first to write the opening line." (currently already partially handled — formalize).
- Notification bell with zero items: "you're all caught up." line.
- Profile with no accepted branches: "no canon yet. keep writing."

## 9. Search (`/search`)

Sticky search input at top (auto-focus). Below: three stacked result sections.

- `stories` — matches `title` / `tagline`.
- `branches` — matches canonical text across all stories (returns story title + branch text snippet w/ highlighted match).
- `authors` — matches handle / bio.
- Each row navigates appropriately. Empty query → recent / trending placeholders.
- Pure client-side filter over mock data. Debounced (100ms).

---

## Shared / infra changes

- **New data files**: `src/lib/mock-stories.ts` (5 stories incl. current), `src/lib/mock-notifications.ts`. Move current `canonical/proposals/seasons/story` into a `stories` registry keyed by id.
- **Extend `Branch`**: `beat?`, `reactions?: Record<string, number>`, `notes?`.
- **`FsUiContext`** gains: `user`, `signIn`, `signOut`, `unreadCount`, `markAllRead`.
- **TopBar** refactored to take a `storyId` prop and render: back-to-discovery chevron (only when on a story route), season switcher, beat-filter chip, read-mode toggle, bell, wallet/sign-in pill. Keep dev "close round" button only on the live story view.
- **Route tree**: TanStack generates automatically from new files. Use `<Link to="/s/$storyId" params={{ storyId }}>` everywhere (no string interpolation).

## Build order (single pass)

1. Data restructure: `mock-stories.ts`, `mock-notifications.ts`, extended `Branch`.
2. Routing: split current index into `s.$storyId.tsx` (story view), new discovery `index.tsx`, `s.$storyId.read.tsx`, `u.$handle.tsx`, `search.tsx`.
3. FsUiContext extensions (user, notifications).
4. Discovery feed (#2).
5. Reader mode (#1).
6. Notifications popover + bell (#3).
7. Beat filter via search params (#4).
8. Reactions row (#5).
9. Notes thread (#6).
10. Sign-in dialog + profile route (#7).
11. Empty/loading states across all views (#8).
12. Search route (#9).

## Out of scope

- Real backend, real auth, persistence beyond `localStorage` (intro flag, signed-in user).
- Real-time updates / websockets.
- Cross-story routing for individual branches (search jumps to story, not exact branch — anchor links are future polish).
