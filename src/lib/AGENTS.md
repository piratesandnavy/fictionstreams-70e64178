- Store prices and package ids live only in src/lib/store-catalog.ts; checkout stays gated by CHECKOUT_ENABLED until a payment provider is connected, so the store never charges or credits client-side.

- Shared character cards live separately from editable story cast; reserve one generation per story/name and atomically charge only after a saved portrait, so co-producers cannot overwrite locked references.
- Spell check charges stars server-side only after a successful AI correction (spell-check.functions.ts), matching the paid cliffhanger pattern so failures never cost stars.
- Anyone signed in may add or AI-scan characters into stories.story_cast via producer-studio.functions (server-side normalizeCast, ≤6); locked portraits stay immutable.
