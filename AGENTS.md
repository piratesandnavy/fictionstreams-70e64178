# Architecture rules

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
- Visual cooldown and Pro bypass are decided by the pure cooldownState helper; Pro is off until a subscription exists.
- Story cast lives in `stories.story_cast` (jsonb, ≤6 {name, anchor}), auto-extracted server-side when the creator leaves WRITE and editable before launch; always pass through `normalizeCast` so AI prompts (cliffhangers, visuals) get bounded, deduped anchors.
- Round clocks start when a proposal arrives (start_round_clock trigger, using stories.cadence_hours) and restart if expired; new stories begin with closes_at null so idle time never closes a fresh round.
- Canon requires CANON_QUORUM (3) distinct voters, decided by the pure pickQuorumWinner helper; below quorum an expired round stays open ("waiting for votes") and cron retries, so stars alone or a solo voter never set canon.
- Visual media is served only through server functions as short-lived signed URLs from a private bucket; viewer access (producer or paid unlock) is decided by the pure canViewVisual helper and prices/split by unlockSplit, so media never leaks through public reads.
- Visual unlocks move stars atomically in the service-role-only unlock_visual function (debit viewer, credit producer share, record unlock once).
- Collaborator invites are link-first: @handles get in-app/push invites, everyone else gets an open invite link (no handle/email) the creator shares via native share or clipboard; never promise email delivery until an email sender exists.
