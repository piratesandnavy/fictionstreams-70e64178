# Disable pinch-zoom on mobile (app-like feel)

Single change in `src/routes/__root.tsx`:

```diff
- { name: "viewport", content: "width=device-width, initial-scale=1" },
+ { name: "viewport", content: "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" },
```

- `maximum-scale=1, user-scalable=no` → no pinch-zoom and no double-tap zoom (mimics native app).
- `viewport-fit=cover` → lets future safe-area-inset usage extend behind iOS notches.

## Caveats (worth knowing, not blockers)

- iOS Safari still zooms inputs whose `font-size < 16px`. Reader/composer inputs are already ≥14–16px; if any specific input zooms in testing, bump that input's `font-size` to 16px rather than weaken the viewport rule.
- Accessibility: disabling user-zoom is technically a WCAG concern. The user explicitly asked for app-like behavior, so we ship it; if they ever want it relaxed, swap to `maximum-scale=5, user-scalable=yes`.

No other files touched.
