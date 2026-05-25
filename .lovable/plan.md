## FictionStreams — clickable prototype (mock data only)

Build the selected "Soft parchment minimal" direction as the homepage. Single-feed, mobile-first centered column, lowercase microcopy, Instrument Serif for prose, Inter for chrome, soft parchment background with yellow accent.

### Scope
- Clickable prototype only. **No backend, no auth, no payments, no Lovable Cloud.** All data is mock arrays in a single TS file.
- One route: `/` (homepage feed). Everything fits on this one screen.

### Design tokens (copied verbatim from selected prototype)
In `src/styles.css`:
- `--background` → parchment `#f9f9f8`
- `--foreground` → ink `#1c1c1a`
- `--accent` → yellow `#eab308`
- Serif font: Instrument Serif (Google Fonts)
- Sans font: Inter
- Generous spacing, `rounded-2xl` cards, ring-based borders, subtle shadows

### Components to build
1. **`<TopBar />`** — sticky top: pulsing accent dot + "season 01: the neon drift" + stars wallet pill (`1,240 ★`).
2. **`<ContributorsRail />`** — horizontal scroll of 4–6 author chips (avatar circle + @handle).
3. **`<CanonicalBranch />`** — past winning branch. Prop `weight` (`high|mid|low`) drives font size (text-3xl / text-xl / text-base) and opacity. Hover reveals stake count + author.
4. **`<PendingProposal />`** — pending branch card. Beat-tag chip (`#sensory`, `#action`, `#twist`, etc.), author, vote/stake button with live %. A "trending" variant uses accent ring + accent button. Clicking vote bumps the % locally (useState) and pulses the button.
5. **`<Composer />`** — floating bottom card pinned to the parent branch. Shows "replying to: …", textarea with live char counter `n/280` (turns accent at 260+, red at 280), beat-tag selector (popover with 4 tags), stake input, "propose" button. Submitting appends a new pending proposal to local state and clears the field.
6. **`Index` route** — composes the above with mock story data: ~4 canonical winners followed by 3 pending proposals, then the floating composer.

### Mock data shape
Single file `src/lib/mock-story.ts`:
```ts
export type Branch = { id; text; author; stakes; weight: 'high'|'mid'|'low' }
export type Proposal = { id; text; author; beat; votePct; trending? }
export const canonical: Branch[] = [...]
export const proposals: Proposal[] = [...]
export const contributors = [...]
```
Story content: an atmospheric Gen Z micro-fiction in the "neon drift" season — short, evocative, lowercase prose, ~4 winning branches + 3 pending proposals.

### Interactions (local state only)
- Vote button → optimistic `votePct` bump + spring scale pulse
- Composer textarea → live char counter
- Submit composer → prepend new proposal to local list with placeholder %
- Beat-tag selector → simple popover

### SEO
- Update `index.html` title to "fictionstreams — write the story together"
- Meta description ~150 chars about collaborative micro-fiction
- Single H1 visually hidden ("fictionstreams") for accessibility; prose is the visual hero

### Out of scope (for now)
- Auth, payments, real wallet, leaderboard page, season archive, profile pages — all deferred until after the prototype lands.