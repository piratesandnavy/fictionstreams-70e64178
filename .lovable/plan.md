## AI cover generator

Wire the "ai" tab in `CoverPickerDialog` to actually generate a manga/anime-style cover using the story's title, tagline, opening beat, plus the user's extra description. Streams a preview into the dialog; on completion the image uploads to Lovable Cloud storage and is set as the cover.

### Backend

1. **Provision `LOVABLE_API_KEY`** via the AI gateway tool (no user action needed).
2. **Storage bucket `story-covers`** (public read) via migration — used to persist generated PNGs so the cover URL survives reloads.
3. **Streaming server route** `src/routes/api/generate-cover.ts`:
   - POST `{ title, tagline, openingBeat, description }`
   - Builds a manga/anime style prompt (sharp linework, cel-shaded, dramatic lighting, 3:4 cover composition, no text) seeded with story fields + user description.
   - Calls `https://ai.gateway.lovable.dev/v1/images/generations` with `openai/gpt-image-2`, `quality: "low"`, `size: "1024x1536"` (3:4), `stream: true`, `partial_images: 2`. Forwards SSE body straight through.
4. **Upload server fn** `src/lib/cover.functions.ts` → `uploadGeneratedCover({ b64 })`: decodes base64, uploads via `supabaseAdmin` to `story-covers/<uuid>.png`, returns the public URL. (Avoids putting a giant data URL into the DB row.)

### Frontend (`CoverPickerDialog`)

- Accept new props `title`, `tagline`, `openingBeat` from `create.tsx`.
- AI tab:
  - Enable the generate button when there's enough story context (title + tagline present) or any description text.
  - On click: stream via `eventsource-parser` + `flushSync`, show partial frames with CSS `blur-2xl → blur-0` transition in a 3:4 preview.
  - On `image_generation.completed`: call `uploadGeneratedCover` with the final base64, set the returned URL as the cover, close dialog.
  - Handle 402/429/4xx with inline toast; keep the prompt text on failure.
  - "regenerate" button after a completed preview.

### Manga/anime prompt template (server)

```
A manga/anime style book cover illustration, 3:4 portrait.
Story: "{title}" — {tagline}.
Scene cue: {opening beat, trimmed to ~240 chars}.
Extra direction: {user description or "—"}.
Style: clean Japanese manga linework, cel-shaded anime coloring, dramatic
cinematic lighting, atmospheric, expressive composition, cover-art framing
with negative space at top for a title. No text, no watermarks, no logos.
```

### Files

- new: `src/routes/api/generate-cover.ts`, `src/lib/cover.functions.ts`, `src/lib/streamImage.ts` (shared SSE parser), migration for `story-covers` bucket
- edit: `src/components/fs/CoverPickerDialog.tsx` (new props, AI tab logic, streaming preview), `src/routes/create.tsx` (pass title/tagline/openingBeat to dialog)
- add dep: `eventsource-parser`

### Out of scope

Upload tab stays "coming soon". Gallery untouched.
