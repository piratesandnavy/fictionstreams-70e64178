- Store prices and package ids live only in src/lib/store-catalog.ts; checkout stays gated by CHECKOUT_ENABLED until a payment provider is connected, so the store never charges or credits client-side.

- Shared character cards live separately from editable story cast; reserve one initial generation per story/name and atomically charge only after a saved portrait. Redesigns keep the current portrait until a replacement is saved, then atomically charge and replace it through the service-role-only database function.
- Spell check charges stars server-side only after a successful AI correction (spell-check.functions.ts), matching the paid cliffhanger pattern so failures never cost stars.
- Anyone signed in may add or AI-scan characters into stories.story_cast via producer-studio.functions (server-side normalizeCast, ≤6); redesigns retain the saved style and anchor and never accept client-supplied references.
- Cover and production art share art-styles.ts; stories.cover_style is the default, only verified Pro may override it for the first portrait, and the first active card then locks portraits and scenes to one resolved style.
- Discovery and jacket participation actions share story-participation.ts; only a confirmed running round with proposals advertises voting, without changing server voting or restart rules.
