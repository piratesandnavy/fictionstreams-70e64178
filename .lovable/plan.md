# Fix the curved "lower edge" under the header

## Diagnosis

The curve you see is the **sticky compact title pill** rendered by `src/components/fs/StoryHeader.tsx`:

```tsx
<div className="fixed top-[60px] ... ">
  <div className="bg-background/90 backdrop-blur-sm ring-1 ring-foreground/10 rounded-full ...">
    <span>{story.title}</span>
    <Link>read →</Link>
  </div>
</div>
```

It's pinned at `top-[60px]` and fades in once you scroll past 120px. But the `TopBar` is now a two-row layout (season switcher row + icons row), making it taller than 60px. The pill ends up peeking out *below* the TopBar — its `rounded-full` bottom is the half-curve you're seeing. Not a glitch in the TopBar itself; a stale overlay from before TopBar gained the season switcher.

## Fix

Delete the sticky compact pill block from `StoryHeader.tsx`. It's now redundant: TopBar's `SeasonSwitcher` already shows the story title + back affordance permanently while scrolling, and the floating "read →" affordance is duplicated by the `BookOpen` icon already in TopBar.

Also drop the now-unused `scrolled` state, the `useEffect` scroll listener, and the `useState`/`useEffect`/`cn` imports if they become unused after the cleanup.

No other files touched. No design tokens or layout changes elsewhere.

## Out of scope

- Re-introducing a smaller sticky reading indicator (can revisit if you want one tuned to the new TopBar height).
- Any reader-route header changes (`s.$storyId.read.tsx` is unaffected; it has its own header).
