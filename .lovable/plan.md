# Fix: reader jumps up when tapping bottom buttons on mobile

## Root cause

In `src/routes/s.$storyId.read.tsx` the "post-gate placement" effect (lines 186–196) lists `scrollToBookmark` and `scrollToDivider` in its dependency array:

```ts
useEffect(() => {
  if (!ready || !gateChoice) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (gateChoice === "resume") scrollToBookmark();
      else if (gateChoice === "latest") scrollToDivider();
      else window.scrollTo({ top: 0, behavior: "auto" });
    });
  });
}, [ready, gateChoice, scrollToBookmark, scrollToDivider]);
```

`scrollToBookmark` is a `useCallback` keyed on `bookmark`. As the user scrolls, the IntersectionObserver debounces a `setBookmark(id)` every ~500ms, which mutates `bookmark`, which recreates `scrollToBookmark`, which retriggers this effect — re-calling `scrollIntoView({ block: "center" })` on the current beat. At the bottom of the article this scrolls the viewport *up* from the action buttons ("jump to vote", "read from start", "back to live", floating "jump to beat N") onto whichever beat just became the bookmark. Mobile makes it more obvious because the buttons live just below the last beat.

It should only run once — when the gate is dismissed.

## Change

Single edit in `src/routes/s.$storyId.read.tsx`:

- Replace the effect's dependency list and body so the placement runs exactly once per gate choice and does not depend on the memoized callbacks. Concretely:
  - Inline the scroll logic (so we don't depend on `scrollToBookmark` / `scrollToDivider` identities), OR
  - Keep the helpers but drop them from deps and leave only `[ready, gateChoice]`, with an ESLint disable comment matching the rest of the file's pattern.

Preferred form (matches the style already used elsewhere in this file, e.g. the deep-link effect at lines 137–147):

```ts
useEffect(() => {
  if (!ready || !gateChoice) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (gateChoice === "resume") {
        const el = bookmark ? branchRefs.current[bookmark.branchId] : null;
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
      } else if (gateChoice === "latest") {
        dividerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    });
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [ready, gateChoice]);
```

This keeps the existing `scrollToBookmark` / `scrollToDivider` callbacks for the other call sites (gate buttons, floating jump-to-bookmark) — only the placement effect is decoupled.

## Out of scope

- IntersectionObserver tuning, bookmark debounce, gate UI, and the floating "jump to beat N" button stay as-is.
- No changes to the story page, rails, or any other route.

## Verification

- On mobile viewport, scroll to the bottom of the reader; tapping near "jump to vote" / "read from start" / "back to live" no longer jerks the page upward.
- Resume / start / latest gate choices still place the viewport correctly on first entry.
- Deep-link `?beat=...` still scrolls the targeted beat into view (separate effect, untouched).
