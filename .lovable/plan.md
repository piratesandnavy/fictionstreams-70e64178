# Gate cards: drop preview text, bump icons

In `src/routes/s.$storyId.read.tsx`:

- `GateButton`: remove the entire `preview` block (the italic `"..."` line under the meta). Drop the `preview` prop from the type and from the three call sites (`pick up`, `start from the beginning`, `jump to the latest beat`). Each card becomes icon + label + meta only — tight and scannable.
- Make the icons bigger so the cards still feel substantial without the preview text:
  - icon circle: `size-7` → `size-10`
  - icon itself: `size-4` → `size-5` at the three call sites (`BookOpen`, `ArrowUp`, `ArrowDown`)
  - bump `gap-2.5` → `gap-3` for breathing room
- Leave the "pick up where you left off" / "start from the beginning" / "jump to the latest beat" copy, meta lines, primary/disabled states, and the "clear bookmark and start over" link untouched.

# Stake popover: don't auto-open the mobile keyboard

In `src/components/fs/StakePopover.tsx`:

- The custom-amount `<input>` currently sits inside the popover with no autofocus. The keyboard pops up because mobile browsers focus the first focusable child of the popover on open (Radix focus trap). Fix by:
  - Adding a hidden focusable sentinel as the popover's initial focus target, OR (cleaner) intercept Radix's `onOpenAutoFocus` on `PopoverContent` with `e.preventDefault()` so nothing inside the popover steals focus on open.
- Result: popover opens, quick-stake chips are visible, the input only focuses (and keyboard appears) when the user explicitly taps the custom input.
- No change to submit logic, balance display, or styles.

# Out of scope

- No changes to gate copy, layout, or the header.
- No changes to stake amounts, wallet, or submit behavior.
- No routing, server-fn, or auth changes.
