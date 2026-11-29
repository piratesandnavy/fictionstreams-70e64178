import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const migration = readFileSync(new URL("../../drizzle/migrations/0002_scope_selected_public_read_policies.sql", import.meta.url), "utf8");
const url = process.env["VITE_SUPABASE_URL"];
const key = process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];

async function anonymousRead(table: string, query: string) {
  if (!url || !key) throw new Error("Public access test configuration is missing");
  const response = await fetch(`${url}/rest/v1/${table}?${query}`, { headers: { apikey: key } });
  const data: unknown = await response.json();
  return { response, data };
}

describe("selected public read access rules", () => {
  for (const table of ["follows", "author_follows"]) {
    it(`${table} limits reads to the follower and denies guest listing`, async () => {
      assert.ok(migration.includes(`ALTER POLICY "${table}: public read" ON public.${table} TO authenticated USING (follower_id = (SELECT auth.uid()));`));
      assert.ok(migration.includes(`REVOKE SELECT ON public.${table} FROM anon;`));
      if (url && key) {
        const { response } = await anonymousRead(table, "select=follower_id&limit=1");
        assert.ok(response.status === 401 || response.status === 403);
      }
    });
  }

  it("stories hides archives while preserving the owner's read path", async () => {
    assert.ok(migration.includes('ON public.stories USING (archived_at IS NULL OR author_id = (SELECT auth.uid()))'));
    if (url && key) {
      const { response, data } = await anonymousRead("stories", "select=id&archived_at=not.is.null");
      assert.equal(response.status, 200);
      assert.deepEqual(data, []);
      const visible = await anonymousRead("stories", "select=id&id=eq.nirvana");
      assert.deepEqual(visible.data, [{ id: "nirvana" }]);
    }
  });

  it("profiles protects unclaimed accounts but preserves public handles and owner access", async () => {
    assert.ok(migration.includes("ON public.profiles USING (NULLIF(btrim(handle), '') IS NOT NULL OR id = (SELECT auth.uid()))"));
    if (url && key) {
      const hidden = await anonymousRead("profiles", "select=handle&handle=is.null");
      assert.equal(hidden.response.status, 200);
      assert.deepEqual(hidden.data, []);
      const visible = await anonymousRead("profiles", "select=handle&handle=eq.%40sina");
      assert.deepEqual(visible.data, [{ handle: "@sina" }]);
    }
  });

  it("branches requires a visible parent story or the branch's author", () => {
    assert.match(migration, /ON public\.branches USING \(\s*author_id = \(SELECT auth\.uid\(\)\) OR EXISTS \(\s*SELECT 1 FROM public\.stories s WHERE s\.id = branches\.story_id/);
  });

  it("seasons requires a visible parent story", () => {
    assert.match(migration, /ON public\.seasons USING \(\s*EXISTS \(SELECT 1 FROM public\.stories s WHERE s\.id = seasons\.story_id\)/);
  });

  it("notes requires a visible branch and story or the note's author", () => {
    assert.match(migration, /ON public\.branch_notes USING \(\s*author_id = \(SELECT auth\.uid\(\)\) OR EXISTS \(\s*SELECT 1 FROM public\.branches b JOIN public\.stories s ON s\.id = b\.story_id\s*WHERE b\.id = branch_notes\.branch_id/);
  });

  it("reactions requires a visible branch and story or the reacting user", () => {
    assert.match(migration, /ON public\.branch_reactions USING \(\s*user_id = \(SELECT auth\.uid\(\)\) OR EXISTS \(\s*SELECT 1 FROM public\.branches b JOIN public\.stories s ON s\.id = b\.story_id\s*WHERE b\.id = branch_reactions\.branch_id/);
  });
});