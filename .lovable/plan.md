## Wire real cover uploads (gallery + upload, AI stays placeholder)

Prereq: enable public buckets in Workspace Settings → Privacy & Security. Once that's on, I'll do the rest in one pass.

### Steps

1. **Create bucket** `story-covers` (public) via the storage tool.

2. **RLS on `storage.objects`** (migration) for that bucket:
   - public read (`SELECT` to `anon, authenticated`)
   - authenticated insert/update/delete restricted to objects under `auth.uid()::text || '/'` prefix
   - 5 MB soft cap enforced client-side; type allowlist `image/png|jpeg|webp`

3. **`CoverPickerDialog.tsx` — Upload tab becomes functional:**
   - replace "coming soon" with a drag/drop + file input
   - validate type + size, then `supabase.storage.from('story-covers').upload(\`${userId}/${crypto.randomUUID()}.${ext}\`, file, { contentType, upsert: false })`
   - get public URL via `getPublicUrl`, preview it, call `onSelect(url)` on confirm
   - show inline progress + error toasts; disable confirm while uploading

4. **AI tab stays UI-only** with a "coming soon" badge (no functional change).

5. **Gallery tab** — unchanged (already working).

6. **No server-fn or schema change needed** — `createStoryFn` already accepts `coverUrl` and writes `stories.cover_url`.

### Files

- `src/components/fs/CoverPickerDialog.tsx` — flesh out Upload tab
- new migration — `storage.objects` policies for `story-covers`

### Out of scope

- AI generation backend
- Image cropping/resizing (we just store what the user uploads)
- Replacing covers after story creation (separate feature)

Ready to flip the public-buckets toggle? Say go once it's enabled and I'll execute.