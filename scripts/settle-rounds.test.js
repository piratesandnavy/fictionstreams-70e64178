import { pooledPayouts } from "../src/lib/betting.ts";
import { pickQuorumWinner } from "../src/lib/quorum.ts";
import { afterAll, expect, mock, test } from "bun:test";

// Exercise the actual cron handler against isolated rows, never the live database.
const tables = {
  stories: [{ id: "test-story", author_id: "owner", closes_at: "2020-01-01T00:00:00Z" }],
  branches: [
    { id: "opening", story_id: "test-story", author_id: "owner", text: "Opening", is_canon: true, is_proposal: false, ord: 1 },
    { id: "winner", story_id: "test-story", author_id: "non-voting-writer", text: "Winning beat", is_canon: false, is_proposal: true, ord: 2 },
  ],
  stakes: [{ id: "stake", story_id: "test-story", user_id: "voter", branch_id: "winner", amount: 5, status: "pending" }],
  story_votes: ["v1", "v2", "v3"].map(user_id => ({ story_id: "test-story", branch_id: "winner", user_id })),
  notifications: [],
};
const emitted = [];
const admin = {
  async rpc(name) {
    expect(name).toBe("settle_story_vote_round");
    const count = tables.story_votes.length;
    const winner = pickQuorumWinner([{ branchId: "winner", total: 5, voterCount: count }]);
    if (!winner) return { data: { settled: false }, error: null };
    const payouts = pooledPayouts(tables.stakes.map(s => ({ id: s.id, branchId: s.branch_id, amount: s.amount })), winner);
    tables.stakes.forEach(s => { s.status = s.branch_id === winner ? "won" : "lost"; s.payout = payouts.get(s.id); s.round_key = "opening"; });
    tables.branches.find(b => b.id === winner).is_canon = true;
    return { data: { settled: true, winnerBranchId: winner, roundKey: "opening" }, error: null };
  },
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
      single() { single = true; return query; },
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
  expect(emitted.filter(n => n.kind === "branch_canon").map(({ title, body, ...event }) => event)).toEqual([{
    userId: "non-voting-writer", kind: "branch_canon",
    storyId: "test-story", deeplink: "/s/test-story", extra: { branchId: "winner" },
  }]);
  expect(emitted.filter(n => n.kind !== "branch_canon").map(row => [row.userId, row.kind])).toEqual([["voter", "stake_won"], ["owner", "round_settled"]]);
  expect(tables.stakes[0].status).toBe("won");
  expect(tables.branches[1].is_canon).toBe(true);
});