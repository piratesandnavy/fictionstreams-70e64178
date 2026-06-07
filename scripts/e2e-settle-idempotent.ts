/**
 * Idempotency e2e for /api/public/cron/settle-rounds.
 *
 * Runs the cron route TWICE against the same story and asserts that the
 * second run is a no-op:
 *   - first run settles canon, marks stakes won/lost, pays wallets, inserts 3 notifs
 *   - second run reports settled: false (or skips our story) for that storyId
 *   - canon, stake rows, wallet balances, and notification counts are unchanged
 *     between the two runs
 *   - story.closes_at advances exactly once
 *
 * Run:
 *   bun scripts/e2e-settle-idempotent.ts
 */
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL =
  process.env.SUPABASE_URL ?? "https://voaleiywatuebqszvpwc.supabase.co";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ANON_KEY =
  process.env.SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_NokY-ut42XY9En8ES31UYg_j7hn6MPy";
const BASE_URL =
  process.env.BASE_URL ??
  "https://project--ed6c3840-63ab-48a9-9830-e38c16d2756a-dev.lovable.app";

if (!SERVICE_KEY) {
  console.error("Missing SUPABASE_SERVICE_ROLE_KEY env");
  process.exit(2);
}

const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

let pass = 0;
let fail = 0;
const log = (ok: boolean, label: string, detail?: unknown) => {
  const mark = ok ? "\x1b[32m✓\x1b[0m" : "\x1b[31m✗\x1b[0m";
  console.log(`${mark} ${label}${ok ? "" : ` — ${JSON.stringify(detail)}`}`);
  ok ? pass++ : fail++;
};

const rand = Math.random().toString(36).slice(2, 8);
const mkEmail = (who: string) => `e2e-idem-${who}-${rand}@test.fictionstreams.local`;

type Created = { id: string; email: string };
async function createUser(who: string): Promise<Created> {
  const email = mkEmail(who);
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: `e2e-${rand}-pw!`,
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`create ${who}: ${error?.message}`);
  return { id: data.user.id, email };
}

async function callCron() {
  const res = await fetch(`${BASE_URL}/api/public/cron/settle-rounds`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: ANON_KEY },
    body: "{}",
  });
  const body = (await res.json()) as {
    ok: boolean;
    processed: number;
    results: Array<{
      storyId: string;
      settled?: boolean;
      winnerBranchId?: string;
      error?: string;
      reason?: string;
    }>;
  };
  return { status: res.status, body };
}

type Snapshot = {
  branches: Array<{ id: string; is_canon: boolean; is_proposal: boolean; ord: number | null }>;
  stakes: Array<{ user_id: string; status: string; payout: number | null; settled_at: string | null }>;
  wallets: Array<{ user_id: string; available: number; pending: number; total_won: number; total_lost: number }>;
  notifCounts: Record<string, number>;
  closesAt: string;
};

async function snapshot(storyId: string, userIds: string[]): Promise<Snapshot> {
  const [branches, stakes, wallets, notifs, story] = await Promise.all([
    admin.from("branches").select("id,is_canon,is_proposal,ord").eq("story_id", storyId),
    admin.from("stakes").select("user_id,status,payout,settled_at").eq("story_id", storyId),
    admin.from("wallet_balances").select("user_id,available,pending,total_won,total_lost").in("user_id", userIds),
    admin.from("notifications").select("user_id,kind").in("user_id", userIds),
    admin.from("stories").select("closes_at").eq("id", storyId).single(),
  ]);
  const notifCounts: Record<string, number> = {};
  for (const n of notifs.data ?? []) {
    const key = `${n.user_id}:${n.kind}`;
    notifCounts[key] = (notifCounts[key] ?? 0) + 1;
  }
  return {
    branches: (branches.data ?? []) as Snapshot["branches"],
    stakes: (stakes.data ?? []) as Snapshot["stakes"],
    wallets: (wallets.data ?? []) as Snapshot["wallets"],
    notifCounts,
    closesAt: story.data!.closes_at as string,
  };
}

function sortById<T extends { id?: string; user_id?: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => ((a.id ?? a.user_id)! < (b.id ?? b.user_id)! ? -1 : 1));
}

function eq(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

async function main() {
  console.log(`\n--- e2e settle-rounds idempotency (run ${rand}) ---\n`);

  const A = await createUser("author");
  const S1 = await createUser("staker1");
  const S2 = await createUser("staker2");
  const users = [A.id, S1.id, S2.id];

  for (const [u, h] of [[A, "@author"], [S1, "@s1"], [S2, "@s2"]] as const) {
    await admin
      .from("profiles")
      .upsert({ id: u.id, handle: `${h}_${rand}`, hue: "bg-amber-200" });
  }

  await admin.from("wallet_balances").upsert([
    { user_id: S1.id, available: 1000, pending: 0, total_won: 0, total_lost: 0 },
    { user_id: S2.id, available: 1000, pending: 0, total_won: 0, total_lost: 0 },
  ]);

  const storyId = `e2e-idem-${rand}`;
  const seasonId = `${storyId}-s01`;
  const closedAt = new Date(Date.now() - 60_000).toISOString();

  const { error: storyErr } = await admin.from("stories").insert({
    id: storyId,
    title: `e2e idem ${rand}`,
    tagline: "test",
    synopsis: "idempotency test",
    author_id: A.id,
    gradient: "from-amber-200 to-rose-200",
    status: "live",
    tags: ["e2e"],
    seasons_count: 1,
    closes_at: closedAt,
  });
  if (storyErr) throw new Error(`story insert: ${storyErr.message}`);

  await admin.from("seasons").insert({
    id: seasonId, story_id: storyId, number: "01", title: "season 1", status: "live", ord: 1,
  });

  const openingId = `${storyId}-b0`;
  await admin.from("branches").insert({
    id: openingId, story_id: storyId, season_id: seasonId,
    text: "opening", author_id: A.id, weight: "high",
    is_canon: true, is_proposal: false, ord: 1,
  });

  const p1 = `${storyId}-p1`;
  const p2 = `${storyId}-p2`;
  const propIns = await admin.from("branches").insert([
    { id: p1, story_id: storyId, season_id: seasonId, parent_branch_id: openingId,
      text: "p1", author_id: S1.id, weight: "mid", is_canon: false, is_proposal: true, ord: 0 },
    { id: p2, story_id: storyId, season_id: seasonId, parent_branch_id: openingId,
      text: "p2", author_id: S2.id, weight: "mid", is_canon: false, is_proposal: true, ord: 0 },
  ]);
  if (propIns.error) throw new Error(`proposals insert: ${propIns.error.message}`);

  const stakeIns = await admin.from("stakes").insert([
    { user_id: S1.id, story_id: storyId, branch_id: p1, amount: 30, status: "pending" },
    { user_id: S2.id, story_id: storyId, branch_id: p2, amount: 50, status: "pending" },
  ]);
  if (stakeIns.error) throw new Error(`stakes insert: ${stakeIns.error.message}`);

  // ---------- run 1 ----------
  console.log("→ first cron call");
  const r1 = await callCron();
  log(r1.status === 200, `run1 HTTP 200`, r1);
  const ours1 = r1.body.results?.find((r) => r.storyId === storyId);
  log(ours1?.settled === true, "run1 settled our story", ours1);
  log(ours1?.winnerBranchId === p2, "run1 winner = p2", ours1);

  const snap1 = await snapshot(storyId, users);
  // sanity that the first run did real work
  const p2After1 = snap1.branches.find((b) => b.id === p2);
  log(p2After1?.is_canon === true && p2After1?.is_proposal === false, "run1: p2 promoted to canon");
  log(snap1.notifCounts[`${S1.id}:stake_lost`] === 1, "run1: 1 stake_lost notif");
  log(snap1.notifCounts[`${S2.id}:stake_won`] === 1, "run1: 1 stake_won notif");
  log(snap1.notifCounts[`${A.id}:round_settled`] === 1, "run1: 1 round_settled notif");
  const closes1 = new Date(snap1.closesAt).getTime();
  log(closes1 - Date.now() > 23 * 3600_000, "run1: closes_at advanced");

  // ---------- run 2 ----------
  console.log("→ second cron call (should be a no-op for our story)");
  const r2 = await callCron();
  log(r2.status === 200, `run2 HTTP 200`, r2);
  const ours2 = r2.body.results?.find((r) => r.storyId === storyId);
  // After settlement, closes_at is in the future → story should NOT appear in results
  // at all. If it does appear, settled must be false.
  log(
    !ours2 || ours2.settled === false,
    "run2: our story not re-settled",
    ours2,
  );

  const snap2 = await snapshot(storyId, users);

  // ---------- compare ----------
  log(eq(sortById(snap1.branches), sortById(snap2.branches)), "branches unchanged between runs", {
    a: sortById(snap1.branches), b: sortById(snap2.branches),
  });
  log(eq(sortById(snap1.stakes), sortById(snap2.stakes)), "stakes unchanged between runs", {
    a: sortById(snap1.stakes), b: sortById(snap2.stakes),
  });
  log(eq(sortById(snap1.wallets), sortById(snap2.wallets)), "wallets unchanged between runs", {
    a: sortById(snap1.wallets), b: sortById(snap2.wallets),
  });
  log(eq(snap1.notifCounts, snap2.notifCounts), "notification counts unchanged between runs", {
    a: snap1.notifCounts, b: snap2.notifCounts,
  });
  log(snap1.closesAt === snap2.closesAt, "closes_at unchanged between runs", {
    a: snap1.closesAt, b: snap2.closesAt,
  });

  // cleanup
  await admin.auth.admin.deleteUser(A.id);
  await admin.auth.admin.deleteUser(S1.id);
  await admin.auth.admin.deleteUser(S2.id);
  await admin.from("stories").delete().eq("id", storyId);

  console.log(`\n${pass} passed, ${fail} failed\n`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
