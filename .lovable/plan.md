# Smarter back button

Currently every top-left `ChevronLeft` is a hardcoded `<Link to="/">` (or to a fixed parent), so it always yanks the user out to discovery even when they arrived from search, a profile, or another story. Disorienting.

## Fix

Introduce one shared `BackButton` component and swap all top-left chevrons to it.

**Behavior**
- If the user has prior in-app history → `router.history.back()` (returns to the exact previous route + scroll).
- If there is no prior history (direct deep-link / new tab / shared URL) → navigate to a route-appropriate `fallback` prop (e.g. story page's back falls back to `/`, reader's back falls back to `/s/$storyId`).

**History detection**
Use TanStack's router history index — it's stored in `window.history.state?.__TSR_index` and starts at 0 on a fresh entry. `index > 0` means we have somewhere to go back to. Wrap in a `useState` set in a `useEffect` so SSR doesn't get involved.

```tsx
// src/components/fs/BackButton.tsx
export function BackButton({ fallback, className, label = "back" }) {
  const router = useRouter();
  const [canGoBack, setCanGoBack] = useState(false);
  useEffect(() => {
    setCanGoBack((window.history.state?.__TSR_index ?? 0) > 0);
  }, []);
  const onClick = (e) => {
    if (canGoBack) { e.preventDefault(); router.history.back(); }
    // else: let the <Link> fallback navigate
  };
  return (
    <Link to={fallback.to} params={fallback.params} onClick={onClick}
          aria-label={label} className={className}>
      <ChevronLeft className="size-4" />
    </Link>
  );
}
```

Rendering as `<Link>` preserves cmd-click / right-click "open in new tab" behavior for deep-link users.

## Swap sites

- `src/components/fs/TopBar.tsx` — story page chevron → `<BackButton fallback={{ to: "/" }} />`
- `src/routes/s.$storyId.read.tsx` — reader chevron → `<BackButton fallback={{ to: "/s/$storyId", params: { storyId: story.id } }} />`
- `src/routes/u.$handle.tsx` — profile chevron → `<BackButton fallback={{ to: "/" }} />`
- `src/routes/create.tsx` — create chevron → `<BackButton fallback={{ to: "/" }} />`
- `src/routes/search.tsx` — search chevron → `<BackButton fallback={{ to: "/" }} />`

Styling (`p-1 -ml-1 rounded-full hover:bg-foreground/5 …`) lifted into the component so all five stay identical.

## Out of scope

- Browser-level back button behavior (already handled by router).
- Breadcrumbs / multi-step back stacks.
- Any other navigation changes.
