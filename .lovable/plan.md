## Scope
Only step 1 of `/create` (the `step === 0` block in `src/routes/create.tsx`) plus the shared sticky bottom action bar.

## Changes

1. **Tip — remove the box**
   Drop the yellow card (`bg-accent/5 ring-1 ring-accent/20` + rounded container) around the tip. Render it as a plain inline hint under the epoch textarea: small wand icon + muted italic serif text in `text-foreground/45`, no background, no ring, no padding card. Reads as a quiet note, not a CTA.

2. **Opening epoch — out of "inactive grey"**
   Re-skin the textarea so it visibly owns the screen:
   - Background: warm paper tint (`bg-foreground/[0.04]` → swap to a soft cream like `bg-[#f4ede0]/60` matching the page warmth) instead of near-invisible `bg-foreground/[0.02]`.
   - Ring: `ring-foreground/15` resting → `ring-foreground/50` on focus (currently too faint).
   - Placeholder: bump to `text-foreground/35`.
   - Slightly larger padding so it reads as the primary input.

3. **Reorder: genre below opening epoch**
   New order on step 1: title → tagline → **opening epoch** → **genre · pick up to 3**. Move the `<Field label="genre …">` block to sit after the epoch field. Validation logic (`titleOk && tagsOk && beatOk`) stays unchanged.

4. **Bottom action bar — clear iPhone home indicator**
   Sticky bar currently uses `py-3` with no safe-area padding, so on iPhones the buttons sit under/next to the home indicator.
   - Add `pb-[max(env(safe-area-inset-bottom),12px)]` to the inner container (keep `pt-3`).
   - Bump vertical breathing room: container `py-3` → `pt-3 pb-3` plus the safe-area pad above.
   - Add matching bottom spacer to `main` so content doesn't sit under the taller bar (increase the existing bottom padding on the scroll area by ~16px).

## Out of scope
- No changes to steps 2 (cover) or 3 (publish).
- No copy changes to the tip text itself.
- No changes to validation, navigation, or the top progress header.

## Technical notes
- Single file: `src/routes/create.tsx`.
- Field component stays as-is; only its children/order change.
- Use Tailwind arbitrary value `pb-[max(env(safe-area-inset-bottom),12px)]` — v4 supports it natively.
