## 1. Faster, lighter AI covers

**Switch the model.** In `src/routes/api/generate-cover.ts`, replace `openai/gpt-image-2` (slow, expensive, large PNGs) with `google/gemini-3.1-flash-image-preview` — "Nano Banana 2". Same SSE shape (Gateway normalizes events), but ~5–10× faster and noticeably cheaper. Rewrite the body for Gemini:

- Use `messages: [{ role: "user", content: prompt }]` + `modalities: ["image", "text"]`.
- Remove `prompt`, `quality`, `size`, `n`, `partial_images` (Gemini doesn't accept them; partials arrive naturally).
- Keep `stream: true` so previews still render progressively.

Keep the existing manga/anime prompt almost as-is — Gemini honors it. Add one line asking for a 3:4 portrait composition (since we can't pass `size`).

**Shrink the upload.** Right now `CoverPickerDialog` ships the raw model PNG (often 1024×1536, ~1–2 MB base64-encoded) to `uploadGeneratedCover`. Add a client-side step before upload:

1. Decode the final-frame data URL into an `Image`.
2. Draw it onto an offscreen canvas at **768×1024** (cover display never needs more — covers render at ≤480 px wide).
3. Export via `canvas.toBlob(..., "image/webp", 0.82)`.
4. Convert blob → base64 and send to `uploadGeneratedCover`.

This cuts stored file size by roughly 8–12× vs. the original PNG and the visible cover quality is identical at the sizes we actually display.

**Accept WebP server-side.** In `src/lib/cover.functions.ts`:
- Add an optional `contentType` field to the input (`"image/webp" | "image/png"`, default `"image/png"` for backward compat).
- Pick the file extension (`.webp` / `.png`) from it and pass to the storage upload.

No change to the public bucket; existing PNGs keep working.

**Out of scope:** sharp/server-side re-encoding (not available in the Worker runtime), and changing the AI Gateway model catalog for other features.

## 2. Duplicate "silk road" story

Two rows from the same author, created 0.7 s apart — classic double-submit:

| id | branches | seasons | stakes | follows |
|---|---|---|---|---|
| `the-silk-road` (keep) | 2 | — | 0 | 0 |
| `the-silk-road-10yb` (delete) | 1 | 1 | 0 | 0 |

Run a migration that deletes the duplicate plus its dependents:

```sql
DELETE FROM branches WHERE story_id = 'the-silk-road-10yb';
DELETE FROM seasons  WHERE story_id = 'the-silk-road-10yb';
DELETE FROM stories  WHERE id       = 'the-silk-road-10yb';
```

(No stakes, follows, bookmarks, or highlights point at it, so nothing else to clean up.)

**Prevent recurrence — light touch.** The `create` form route already derives the id from the slug; the `-10yb` suffix means an existing-id fallback ran twice. I'll add a simple submit-lock in `src/routes/create.tsx` (disable the submit button + ignore re-entry while the create server fn is in flight) so a double-click can't create two stories under different ids.

## Technical notes

- Gemini image streaming uses the same `image_generation.partial_image` / `image_generation.completed` events post-Gateway, so `src/lib/streamImage.ts` and the `CoverPickerDialog` parser need **no** changes.
- The 12 MB base64 cap in `uploadGeneratedCover` stays — WebPs will be well under 200 KB.
- No new dependencies.

## Files touched

- `src/routes/api/generate-cover.ts` — model + body swap.
- `src/components/fs/CoverPickerDialog.tsx` — canvas resize + WebP encode before upload.
- `src/lib/cover.functions.ts` — accept `contentType`, store `.webp`.
- `src/routes/create.tsx` — submit-lock on the create handler.
- One migration to delete the duplicate story rows.
