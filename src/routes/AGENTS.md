- Page transitions use a stable, unkeyed root shell with a subtle nonblank reveal and reduced-motion support; SoftDissolve starts navigation immediately, so the source never fades away while data loads.
- Reader Mode hosts Producer Cut and Producer Studio so creation needs no jacket.
- Card-back status taps cue the existing participation link without navigation or flipping; use a cancellable one-shot animation and glow-only reduced-motion feedback so repeat taps remain safe.

- Reader entry positions once before revealing content: pending intent outranks a linked drop, then a saved bookmark, then top. Reader entry links disable router scroll resets so independent effects cannot bounce readers between destinations.

- The first-visit landing on /how-it-works is decided only on the homepage, by the shared rule in src/lib/walkthrough.ts (inline head script for hard loads, beforeLoad for in-app arrivals); crawlers and browsers with existing app data always get the homepage, so SEO and returning readers are unaffected.
- The walkthrough's night palette is the scoped `.theater` token override in styles.css; its demos compute from the real rule helpers (quorum, voting-arena, visual-ladder) so the copy cannot drift from the app.
