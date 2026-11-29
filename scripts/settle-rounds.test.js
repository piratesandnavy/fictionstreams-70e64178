import { afterAll, expect, mock, test } from "bun:test";

// Exercise the actual cron handler against isolated rows, never the live database.
const tables = {
  stories: [{ id: "test-story", author_id: "owner", closes_at: "2020-01-01T00:00:00Z" }],
  branches: [
    { id: "opening", story_id: "test-story", author_id: "owner", text: "Opening", is_canon: true, is_proposal: false, ord: 1 },
    { id: "winner", story_id: "test-story", author_id: "non-voting-writer", text: "Winning beat", is_canon: false, is_proposal: true, ord: 2 },
  ],
  stakes: [{ id: "stake", story_id: "test-story", user_id: "voter", branch_id: "winner", amount: 5, status: "pending" }],
  notifications: [],
};
const emitted = [];
const admin = {
  from(table) {
    let filters = [];
    let columns = null;
    let update = null;
    let limit = Infinity;
    let single = false;
    const query = {
      select(value) { columns = value; return query; },
      eq(key, value) { filters.push(row => row[key] === value); return query; },
      lt(key, value) { filters.push(row => row[key] !== null && row[key] < value); return query; },
      order() { return query; },
      limit(value) { limit = value; return query; },
      maybeSingle() { single = true; return query; },
      update(value) { update = value; return query; },
      insert(rows) { tables[table].push(...rows); return Promise.resolve({ error: null }); },
      then(resolve, reject) {
        const rows = tables[table].filter(row => filters.every(filter => filter(row))).slice(0, limit);
        if (update) rows.forEach(row => Object.assign(row, update));
        const data = rows.map(row => columns ? Object.fromEntries(columns.split(",").map(key => [key, row[key]])) : row);
        return Promise.resolve({ data: single ? data[0] ?? null : data, error: null }).then(resolve, reject);
      },
    };
    return query;
  },
};
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: admin }));
mock.module("@/lib/notifications.server", () => ({ emitNotification: async options => emitted.push(options) }));
mock.module("@tanstack/react-router", () => ({ createFileRoute: () => options => options }));
const { Route } = await import("../src/routes/api/public/cron/settle-rounds.ts");
const previousKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
process.env["SUPABASE_PUBLISHABLE_KEY"] = "isolated-test-key";
afterAll(() => {
  if (previousKey === undefined) delete process.env["SUPABASE_PUBLISHABLE_KEY"];
  else process.env["SUPABASE_PUBLISHABLE_KEY"] = previousKey;
  mock.restore();
});

test("automatic settlement notifies a winning non-voter separately from owner and voters", async () => {
  const response = await Route.server.handlers.POST({ request: new Request("http://localhost/api/public/cron/settle-rounds", {
    method: "POST", headers: { apikey: "isolated-test-key" },
  }) });
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body.results[0].settled).toBe(true);
  expect(emitted).toEqual([{
    userId: "non-voting-writer", kind: "branch_canon", title: "your beat became canon", body: "Winning beat",
    storyId: "test-story", deeplink: "/s/test-story", extra: { branchId: "winner" },
  }]);
  expect(tables.notifications.map(row => [row.user_id, row.kind])).toEqual([["voter", "stake_won"], ["owner", "round_settled"]]);
  expect(tables.stakes[0].status).toBe("won");
  expect(tables.branches[1].is_canon).toBe(true);
});