
# Three changes to "start a story"

## 1. Pitch step (step 0) — redesign for consistency

Current screen mixes pill chips, large serif inputs, all-caps micro labels, and a horizontal scrolling tag rail. Make it match the minimal site language (paper bg, hairline rules, lowercase serif, no boxed cards).

Field order, top → bottom:
1. **title** — serif input (unchanged)
2. **the opening epoch** — textarea + counter (unchanged)
3. **tagline** — serif textarea + counter (unchanged)
4. **genre** — moved to the bottom

Genre redesign (no horizontal scroll):
- Label: `genre · pick up to 3`.
- Default render: the **3 most popular genres** as wrapped pills — `literary`, `romance`, `sci-fi` — plus a `+ more` pill.
- Click `+ more` → all remaining genres expand inline (wrap, not scroll). `+ more` becomes `– less`.
- If a user has any selection outside the top three, those selected pills also stay visible in the collapsed state so the selection never hides.
- Pills keep the existing minimal style (hairline ring, filled when active).

Spacing: tighten section gaps from `space-y-7` to `space-y-8` with a hairline divider between sections so the page reads as one quiet column, not stacked cards. Remove the all-caps micro-labels' uppercase tracking on this screen and use the same lowercase label style used elsewhere (`text-foreground/45 text-[11px] lowercase`).

## 2. "Your fiction is live" celebration — redesign + reuse for every publish

File: `src/components/fs/intro/FirstPublishOverlay.tsx` — rename intent to `PublishCelebrationOverlay` (export both names for back-compat) and trigger it on **every** story publish, not only the first.

- Drop the localStorage gate (`fs_first_publish_v1`). Always show on successful `createStoryFn`.
- The +25 ★ wallet bonus stays first-publish-only: only call `grantFirstPublishBonusFn` if the user has no prior published story (or keep the localStorage flag scoped just to bonus eligibility, server already idempotent — keep server call but only render the bonus pill when `granted.ok === true && granted.amount > 0`).

Visual redesign (match site minimal language — same paper bg already used, but strip the boxed feel):
- **Slide 1 — celebration**:
  - Headline: `your fiction is live.` (not "your first fiction is live")
  - Sub: `<title>` in serif italic, then `readers are arriving.`
  - Animated stars: three serif ★ glyphs fade/float in sequentially (replace current SVG sparkle), settle into a centered cluster. Subtle ease, no confetti.
  - Primary CTA: **`claim your stars`** (only if a bonus is pending) → on click, animates the cluster into a small `+N ★ in your wallet` pill, then reveals a secondary CTA below.
  - Secondary CTA (revealed after claim, or shown immediately if no bonus): **`spend them on a story`** → routes to the highest-priority open vote (existing `featured[0]` logic), dismissing the overlay.
  - Helper line under the secondary CTA: `shape other stories. write thousands with others.`
  - Tertiary text link at bottom: `read my new story instead` (unchanged).
- Drop slides 2 + 3 entirely. The single celebratory slide replaces the 3-step carousel. Remove dots and `back` chevron.
- Remove the dark boxed `WHAT ARE STARS?` button — replace with the minimal pill button style used site-wide.

## 3. Co-authors — real invitation workflow (link + email)

### Data model (migration)

```sql
create type public.story_collaborator_role as enum ('co_author','editor','viewer');
create type public.invitation_status as enum ('pending','accepted','declined','revoked','expired');

create table public.story_collaborators (
  id uuid primary key default gen_random_uuid(),
  story_id text not null references public.stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role story_collaborator_role not null default 'co_author',
  invited_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (story_id, user_id)
);

create table public.story_invitations (
  id uuid primary key default gen_random_uuid(),
  story_id text not null references public.stories(id) on delete cascade,
  invited_by uuid not null references auth.users(id) on delete cascade,
  invitee_email text,
  invitee_handle text,            -- @handle (lowercased) when invited by handle
  invitee_user_id uuid references auth.users(id), -- resolved when handle matches
  role story_collaborator_role not null default 'co_author',
  token text not null unique,     -- random URL-safe token for /invite/:token
  status invitation_status not null default 'pending',
  expires_at timestamptz not null default (now() + interval '14 days'),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
```

GRANTs + RLS:
- `story_collaborators`: authenticated can `select` rows where they are the user OR they own the story. Only story owner can insert/delete (server-side via service role).
- `story_invitations`: only the story owner can select their story's invitations. Inserts/updates via server-side admin client. A separate public-readable view is **not** added; lookup by token is done server-side.

### Server functions (`src/lib/collaborators.functions.ts`)

- `inviteCollaboratorsFn({ storyId, invites: Array<{handle?: string; email?: string; role}> })` — owner only. For each invite:
  - If `handle` resolves to a profile → set `invitee_user_id`, create a pending invitation, and create an in-app notification (`type: 'collab_invite'`).
  - If `email` is given → create pending invitation with token; enqueue an email (see email section).
  - Returns `{ link: string }` per invite (always usable: `${origin}/invite/${token}`).
- `listCollaboratorsFn({ storyId })` — owner only. Returns accepted collaborators + pending invitations.
- `updateCollaboratorRoleFn({ storyId, userId, role })` — owner only.
- `removeCollaboratorFn({ storyId, userId })` — owner only.
- `revokeInvitationFn({ invitationId })` — owner only.
- `getInvitationByTokenFn({ token })` — public; returns story preview + inviter handle + status.
- `acceptInvitationFn({ token })` — authenticated; resolves token, inserts into `story_collaborators`, marks invitation accepted, creates notification for inviter.

### UI

**Step 3 (Cadence) "co-authors" block — rebuild**

Replace the current `@handle` text input with a real manager:
- Input row with a small mode toggle (`@handle` | `email`) and an "invite" button.
- Below: list of pending invites (chip + role select + revoke). Role select offers `co-author` / `editor` / `viewer` with a one-line description on focus.
- After launch: invites are sent at publish time (server function called inside `createStoryFn` success handler with the captured pending list, using the returned `storyId`).
- The pending list persists in component state pre-launch; immediately after launch we POST to `inviteCollaboratorsFn` and toast `<n> invitations sent`.

**New route `/s/$storyId/collaborators`** — minimal manager page (author only):
- Header: story title + back link.
- Section A: **accepted collaborators** — handle + role select + remove.
- Section B: **pending invitations** — handle/email + role + copy-link button + revoke. Each row exposes the URL `${origin}/invite/${token}`.
- "invite more" form (same as step 3 block).
- Linked from `AuthorTools` on the story page.

**New public route `/invite/$token`**:
- SSR-friendly loader calls `getInvitationByTokenFn`. Renders the story cover, title, inviter handle, and an `accept` button.
- If not signed in → open the existing `SignInDialog` first; after sign-in, calls `acceptInvitationFn`.
- On success → redirect to `/s/$storyId` with a toast `you're now a co-author of <title>`.
- Handles `expired`, `revoked`, `accepted` states with clear messaging.

### Email (transactional)

This requires a verified email domain on Lovable Cloud. Two-phase rollout in this plan:

**Phase A (this turn):** ship the link-based flow end-to-end so the user can already share invite URLs and accept them in-app. In `inviteCollaboratorsFn`, when an `email` is provided we still store the invitation and surface the link in the UI ("copy invite link" button), and toast `email delivery pending domain setup` so nothing silently fails.

**Phase B (follow-up triggered in this same plan):** scaffold the email pipeline.
- Show the email setup dialog so the user verifies a sending domain.
- After the dialog completes: call `setup_email_infra`, then `scaffold_transactional_email`, then create a `send_collab_invite` queue handler + React Email template (`CollabInvite.tsx`) that contains: inviter handle, story title + tagline, cover thumbnail, role, accept button → invite URL, expiry note.
- Wire `inviteCollaboratorsFn` to enqueue an email via the generated helper for any invite with `invitee_email`.
- Phase B does not block Phase A — if the user hasn't completed domain setup, invitations still work via the copyable link + in-app notification.

### Notifications

Extend `addNotification` (FsUiContext) with two types:
- `collab_invite` — shown to invitee when invited by handle. Tapping routes to `/invite/$token`.
- `collab_accepted` — shown to inviter when an invite is accepted.

## Out of scope

- Granular per-role permissions enforcement on stake/branch/settle endpoints (roles are stored and shown; permission gating beyond "author can settle" is a follow-up).
- Resending an email after revoke (use revoke + re-invite).
- Bulk CSV invite.
