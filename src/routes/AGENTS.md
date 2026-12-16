- Page transitions use a stable, unkeyed root shell with a subtle nonblank reveal and reduced-motion support; SoftDissolve starts navigation immediately, so the source never fades away while data loads.
- Reader Mode hosts Producer Cut and Producer Studio so creation needs no jacket.
- Card-back status taps cue the existing participation link without navigation or flipping; use a cancellable one-shot animation and glow-only reduced-motion feedback so repeat taps remain safe.

- Reader entry positions once before revealing content: pending intent outranks a linked drop, then a saved bookmark, then top. Reader entry links disable router scroll resets so independent effects cannot bounce readers between destinations.

- The first-visit landing on /how-it-works is decided only on the homepage, by the shared rule in src/lib/walkthrough.ts (inline head script for hard loads, beforeLoad for in-app arrivals); crawlers and browsers with existing app data always get the homepage, so SEO and returning readers are unaffected.
- The walkthrough is a scroll keynote: scenes carry `data-scene` and read their scroll progress from the `--p` CSS variable written by `use-scroll-scenes.ts`; motion lives in the `.kn-*` classes in styles.css, and the resting CSS value shows each scene's finished frame for reduced-motion and no-script visitors.

- Reader Mode themes set `data-reader-theme` on `<html>` while the reader is mounted and only redefine color tokens, never padding or radius, so the whole screen and portaled menus recolor without reflowing text; story header text sizes in `em` so it follows the type-size setting.
