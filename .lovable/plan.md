## Goal

Reshape onboarding into a paced, New Yorker-style sequence where the user writes their first story, *earns* a generated cover as a reward, then signs in to save it — with staking explained only after the magic moment, not before.

## New step order (8 screens total)

```
0  Welcome              (exists, restyled — NYer cover masthead)
1  The Loop             (exists, restyled — illustrated)
2  Wallet + Handle      (was step 3 — moves up; staking removed)
3  Write the Draft      (NEW — title + tagline + first beat only)
4  Reveal the Cover     (NEW — reward screen, AI cover renders large)
5  Sign in & Publish    (NEW — account gate framed as "put your name on it")
6  About Staking        (NEW — explained now that they have something to defend)
7  Payoff               (exists — opens their story)
```

Step 2 (old interactive stake demo) is **removed** from onboarding — staking now lives at step 6 as a *story*, not a demo.

## New Yorker visual language (applies to all 8 screens)

- **Masthead treatment**: each step has a thin top rule, tiny "PRICE" / "NO. 0X" / date-style metadata in the corners, and a serif display headline that dominates like a cover title.
- **One bold illustration per screen** — flat, high-contrast, ink-on-cream. SVG, no AI cover gen for these.
- Palette already in `styles.css`: `--color-paper` `#f5f1e8`, `--color-ink` `#1a1a17`. Add a single accent `--color-vermillion` `#c0392b` for spot color (the Eustace red).
- Headlines: Instrument Serif (already loaded), tighter leading (1.02), larger sizes.
- Body: serif italic for taglines, sans for UI.
- Hairline rules (1px ink/15) between zones — never card shadows.

## Screen-by-screen

### 3 — Write the Draft (split from current StepFirstStory)
Stripped to **just the three fields**, no cover panel, no submit. NYer cover layout: huge serif "Draft №1" headline at top, three editorial-style underlined fields stacked full-width. Live char counts as tiny tabular hints. CTA: **"summon the cover →"** (disabled until title+tagline ≥ min length; beat optional but encouraged).

### 4 — Reveal the Cover (NEW reward screen)
Full-bleed paper background. The moment the user lands here, `/api/generate-cover` streams. The cover renders **large and centered** (max-w 420, aspect 3/4) inside a faux magazine frame: "THE NEW [HANDLE]" masthead-style header above it using their title, date stamp in corner, their tagline as the cover line below. Blurred partial frames sharpen to final (existing `streamImage` + blur pattern, unchanged). One regen allowed (existing one-shot rule). CTA: **"i'll keep it →"**. If generation fails: graceful "your cover will be drawn later" + continue.

### 5 — Sign in & Publish (NEW)
Framing copy: *"Every issue needs a name on the spine."* Google + email sign-in (existing `openSignIn` flow, or inline if cheap). On success, `createStoryFn` fires with the draft + uploaded cover, then auto-advances to step 6. Draft is held in component state across sign-in (same pattern already used).

### 6 — About Staking (NEW)
Single-screen editorial explainer — not interactive. Illustration: a small ink drawing of two hands placing chips on a folded page. Three short stanzas:
> *Readers don't just read. They back lines they believe should become canon. Stake on the right one, your name moves up the spine. Stake on the wrong one, the page turns without you.*

CTA: **"open my story →"** → step 7 payoff → navigate to `/s/<id>`.

## Files

**Edit**
- `src/components/fs/IntroOverlay.tsx` — reorder steps to 8 indices; new gating; pass draft state down; orchestrate auto-create on sign-in.
- `src/components/fs/intro/StepFirstStory.tsx` — slim to fields-only (rename → `StepDraft.tsx`); remove cover panel and submit.
- `src/components/fs/intro/StepWelcome.tsx`, `StepLoop.tsx`, `StepHandle.tsx`, `Payoff.tsx` — restyle to NYer masthead language (typography + corner metadata + illustration polish only; no behavior change).
- `src/styles.css` — add `--color-vermillion`; tighten serif headline utility class.

**Create**
- `src/components/fs/intro/StepDraft.tsx` (renamed from StepFirstStory, fields only)
- `src/components/fs/intro/StepCoverReveal.tsx` (cover gen + magazine frame)
- `src/components/fs/intro/StepPublish.tsx` (sign-in gate + auto-create)
- `src/components/fs/intro/StepStakingStory.tsx` (editorial explainer)

**Delete**
- `src/components/fs/intro/StepStake.tsx` (interactive demo no longer used)
- Old `StepFirstStory.tsx` (replaced by StepDraft)

## Technical notes

- Draft state (`title`, `tagline`, `beat`, `coverDataUrl`) lifts into `IntroOverlay` so steps 3 → 4 → 5 share it.
- Cover upload + `createStoryFn` move into step 5's submit handler (after auth), keeping step 4 purely visual.
- Reuse existing `streamImage`, `optimizeForUpload`, `uploadGeneratedCover`, `createStoryFn`, `openSignIn` — no new server work.
- Auto-open key bumps `fs_intro_v5` → `fs_intro_v6` so existing users see the new flow once.
- Progress bar denominator becomes 8.

## One question

The staking explainer (step 6) — keep it as **a) a single static editorial page** (recommended; matches the "story, not demo" intent) or **b) restore a small tactile interaction** (one chip drop, no stakes)? Default **a** unless you say otherwise.
