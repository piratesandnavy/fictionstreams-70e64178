# Architecture rules
- Legal documents use the shared LegalPage layout and LegalLinks navigation; disclosures must match actual service behavior and preserve non-waivable rights, without claiming regulatory immunity or recorded acceptance from UI notices alone.
- Preload links on intent with a short delay and keep preload stale time zero so Query owns freshness; never key the root Outlet shell on pathname, which remounts route state and creates blank frames.
- On publish, clear creation storage and form state together; keep celebration data separate and suspend draft saving to prevent published content returning as a draft.
- Resolve visual character selections against saved cast server-side; clients send names, not anchors. Share cadence presets in story-cadence.ts so creation choices remain testable.
- Story selection lands on `/s/$storyId` (Story View); its route redirects to Reader Mode only for `beat` deep links, preserving hash with replace history, so shared drop links still open the drop.
- Count readers through the authenticated record_story_read RPC and a unique story/account row; observe visible canon drops in the reader and maintain the public count atomically by trigger so revisits cannot inflate it.

- Assemble story participants through a pure helper from the creator, canon/open-proposal authors, and voter identities; return only public handle and avatar hue so private stake details never leave the server.
- Load participants with the story detail query and periodically refresh while visible; private stake realtime events cannot announce every voter to every reader.
- Scope public content reads through visible parent stories and preserve owner reads; follow relationships are owner-only and unclaimed profiles are not public.
- Reader voting reuses the regular proposal carousel, position card, composer, wallet actions, and tally query keys; keep both views on the same voting mechanics.
- Display publish rewards only from confirmed grant results; keep this decision in a pure helper so pending and repeat grants cannot promise coins.
- Automatic settlement emits the winning writer's canon notification through the shared notification emitter, independent of ownership or stakes, so native push preferences apply.
- Generate composer cliffhangers through an authenticated server function; validate three distinct append-only endings against the drop limit to preserve drafts and prevent overflow.
- Keep proposal stake options and affordability validation in a browser-safe pure helper, separate from cliffhanger generation, so the shared composer submits the selected wallet amount in both story views.
- Map database stake statuses to wallet display statuses through a pure helper, and treat only a pending stake as an open position, so refunded or settled rows never appear as staked.
- Build drop visual prompts in a pure helper from a curated style, canon drop text, cast anchors and a patron scene description cleaned and capped by cleanScene (300 chars); the style preset and canon text keep streams coherent.
- Charge panel coins only after a successful image; charge video coins at job start and refund on failure; all coin moves run server-side through service-role-only functions.
- Pro adds viewing, cooldown and style-variant perks; anyone with stars may generate.
- Story cast lives in `stories.story_cast` (jsonb, ≤6 {name, anchor}), auto-extracted server-side when the creator leaves WRITE and editable before launch; always pass through `normalizeCast` so AI prompts (cliffhangers, visuals) get bounded, deduped anchors.
- Round clocks start when a proposal arrives (start_round_clock trigger, using stories.cadence_hours) and restart if expired; new stories begin with closes_at null so idle time never closes a fresh round.
- Free votes use one story_votes row per account/round. cast_story_vote locks the story and restarts expired unfinished clocks before retaining or switching votes; settled branches stay closed. Aggregate tallies hide identities. settle_story_vote_round locks stories: unique leader with quorum, ties wait, largest-remainder payouts and atomic wallet credits.
- Reader and portfolio media require producer, paid/ad pass or active Pro access before signing private URLs; cap Pro-only URLs by expiry.
- Ad passes use an account-locked service-only RPC and unique receipts; no client completion endpoint before provider verification exists.
- Visual unlocks move stars atomically in the service-role-only unlock_visual function (debit viewer, credit producer and canon author shares, record unlock once).
- Collaborator invites are link-first: @handles get in-app/push invites, everyone else gets an open invite link (no handle/email) the creator shares via native share or clipboard; never promise email delivery until an email sender exists.
- Profile public content uses a publishable client and visible-parent reads; privileged network projections expose only claimed handles, avatar hues and optional avatar photos, never raw follow relationships or financial state.
- Profile photos are browser-compressed squares in the public profile-avatars bucket, with owner-folder storage policies; both the profile save function and a database trigger accept only the signed-in user's own avatar object URL, while missing photos render monograms rather than procedural sigils.
- Profile shelves use real story/bookmark fields for roles, countdowns and canon progress; cover selection opens Story View and only the explicit reading action deep-links to Reader Mode.
- Profile owner details take identity only from authenticated middleware; reading shelves, balances and producer receipts remain private, while portfolio media reuses permanent unlock checks and signed URLs.
- Reading, highlights, visual playback and readership tracking live in Reader Mode; the jacket mounts no reading observers or visual polling.
- Story mode is a cover-and-credits jacket; its reading and voting links target Reader Mode.
- Favoriting a story costs FAVORITE_COST stars charged only through the authenticated favorite_story RPC (no direct follows insert), so a favorite can never be added for free or charged twice.
- Resident AI co-authors run only from the dedicated cron route `/api/public/cron/ai-coauthors` (never inside settle-rounds) under a DB lease, with at most one AI generation per run and a pause on credit/permission failures; timing, vote choice and prompt construction live in the pure `ai-coauthors.ts` helper, and AI votes go through the service-only `ai_resident_vote` (free, final, never on own branch), so settlement stays fast and AIs never bet. Prompts retain the opening plus three ordered canon beats, mirror narrative voice and require immediate-moment, non-clichéd, meaningfully contrasting branches.
- The platform's share of paid visual unlocks is recorded in the service-role-only platform_treasury_ledger inside unlock_visual, so platform revenue is tracked instead of burned.
- Auth emails send from notify.fictionstreams.com via the /lovable/email routes; /lovable/* bypasses app middleware because each route authenticates itself.
- Quick "add branch" posts join the current pool; edits allowed 60s until a vote/bet, via pure canEditBranch re-checked server-side.


- Voting Arena derives leaders and ties from public distinct-vote tallies only; quorum is not canon confirmation. Celebrate only a previously pending branch entering canon in the open reader, never initial loads, to avoid false victories.

- Producer Cut reuses canon text and saved portraits without accepting client anchors. Storyboards store 2–3 ordered panel URLs on one panel visual so votes, permanent unlocks and royalties apply once per cut; charge only after every image succeeds, and use tap/previous/next controls rather than horizontal swipe. Visual credits expose only a server-counted ready-video rank, never producer account IDs or balances.
- The writer's rake (WRITER_RAKE_PCT in voting-arena.ts) is paid inside settle_story_vote_round; change both together so the arena copy matches the actual payout.
- Reader Mode themes set `data-reader-theme` on `<html>` while the reader is mounted and only redefine color tokens, never padding or radius, so the whole screen and portaled menus recolor without reflowing text; story header text sizes in `em` so it follows the type-size setting.
