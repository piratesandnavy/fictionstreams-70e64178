## Replace gallery with generic template covers

The gallery currently shows the five story-specific covers (the long quiet, neon drift, low orbit, saltwater, before static). Replace them with generic, story-agnostic book-cover templates so the picker offers reusable looks instead of stealing covers from existing stories.

### Generate template covers
Use the agent-side `imagegen` tool (standard tier, 3:4 portrait, 768x1024) to create ~8 cover textures with no characters, text, or scene-specific imagery. Each one is just a surface/material/mood:

1. `leather` — aged dark leather book cover with subtle grain and stitched border
2. `linen` — natural cream linen cloth binding, soft weave texture
3. `paper` — creased off-white parchment with deckle edge
4. `noir` — moody black ink wash with gold pinstripe
5. `velvet` — deep crimson velvet with embossed corner flourish
6. `gilded` — antique gold foil pattern on forest green
7. `marble` — pale marbled endpaper swirl (blue/cream)
8. `nebula` — abstract cosmic gradient, deep purple to black

Save under `src/assets/covers/templates/` as `.jpg` + adjacent `.asset.json` pointers via `lovable-assets create` (matching the existing covers pattern).

### Wire them into the picker
`src/components/fs/CoverPickerDialog.tsx`:
- Drop the 5 story-cover imports and the current `GALLERY` array.
- Import the 8 new template asset JSONs.
- Build `GALLERY` from those, label = material name (lowercase).
- Layout, picking logic, upload/ai tabs all unchanged.

The story-cover JSON files in `src/assets/covers/` stay — they're still used as the actual cover images on those stories' DB rows. Only the picker's gallery list changes.
