/**
 * End-to-end test for /api/public/cron/settle-rounds.
 *
 * What it does:
 *   1. Creates 3 throwaway auth users (author A, stakers S1 + S2)
 *   2. Seeds wallets, a story with closes_at in the past, two proposals
 *   3. Stakes S1=30 on P1, S2=50 on P2
 *   4. POSTs the cron route
 *   5. Asserts canon flipped to P2, stakes settled, wallets moved,
 *      notifications inserted, story closes_at advanced ~24h
 *   6. Cleans up the auth users (CASCADE removes everything else)
 *
 * Required env:
 *   SUPABASE_URL                  (defaults to project URL below)
 *   SUPABASE_SERVICE_ROLE_KEY     (from project secrets)
 *   BASE_URL                      (defaults to preview URL below)
 *
 * Run:
 *   bun scripts/e2e-settle-round.ts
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
const mkEmail = (who: string) => `e2e-${who}-${rand}@test.fictionstreams.local`;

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

async function main() {
  console.log(`\n--- e2e settle-rounds (run ${rand}) ---\n`);

  const A = await createUser("author");
  const S1 = await createUser("staker1");
  const S2 = await createUser("staker2");
  console.log(`users  A=${A.id.slice(0, 8)}  S1=${S1.id.slice(0, 8)}  S2=${S2.id.slice(0, 8)}`);

  // profile handles
  for (const [u, h] of [[A, "@author"], [S1, "@s1"], [S2, "@s2"]] as const) {
    await admin
      .from("profiles")
      .upsert({ id: u.id, handle: `${h}_${rand}`, hue: "bg-amber-200" });
  }

  // seed wallets (trigger creates rows automatically; just top them up)
  await admin.from("wallet_balances").upsert([
    { user_id: S1.id, available: 1000, pending: 0, total_won: 0, total_lost: 0 },
    { user_id: S2.id, available: 1000, pending: 0, total_won: 0, total_lost: 0 },
  ]);

  const storyId = `e2e-${rand}`;
  const seasonId = `${storyId}-s01`;
  const closedAt = new Date(Date.now() - 60_000).toISOString();

  // story + season + opening canon
  const { error: storyErr } = await admin.from("stories").insert({
    id: storyId,
    title: `e2e ${rand}`,
    tagline: "test",
    synopsis: "test story",
    author_id: A.id,
    gradient: "from-amber-200 to-rose-200",
    status: "live",
    tags: ["e2e"],
    seasons_count: 1,
    closes_at: closedAt,
  });
  if (storyErr) throw new Error(`story insert: ${storyErr.message}`);

  await admin.from("seasons").insert({
    id: seasonId,
    story_id: storyId,
    number: "01",
    title: "season 1",
    status: "live",
    ord: 1,
  });

  const openingId = `${storyId}-b0`;
  await admin.from("branches").insert({
    id: openingId,
    story_id: storyId,
    season_id: seasonId,
    text: "opening",
    author_id: A.id,
    weight: "high",
    is_canon: true,
    is_proposal: false,
    ord: 1,
  });

  // two proposals
  const p1 = `${storyId}-p1`;
  const p2 = `${storyId}-p2`;
  const propIns = await admin.from("branches").insert([
    {
      id: p1,
      story_id: storyId,
      season_id: seasonId,
      parent_branch_id: openingId,
      text: "proposal one",
      author_id: S1.id,
      weight: "medium",
      is_canon: false,
      is_proposal: true,
      ord: 0,
    },
    {
      id: p2,
      story_id: storyId,
      season_id: seasonId,
      parent_branch_id: openingId,
      text: "proposal two",
      author_id: S2.id,
      weight: "medium",
      is_canon: false,
      is_proposal: true,
      ord: 0,
    },
  ]);
  if (propIns.error) throw new Error(`proposals insert: ${propIns.error.message}`);

  // stakes (trigger moves available → pending)
  const stakeIns = await admin.from("stakes").insert([
    { user_id: S1.id, story_id: storyId, branch_id: p1, amount: 30, status: "pending" },
    { user_id: S2.id, story_id: storyId, branch_id: p2, amount: 50, status: "pending" },
  ]);
  if (stakeIns.error) throw new Error(`stakes insert: ${stakeIns.error.message}`);

  // snapshot wallets after stake
  const wBefore = await admin
    .from("wallet_balances")
    .select("*")
    .in("user_id", [S1.id, S2.id]);
  const before = new Map(wBefore.data!.map((r) => [r.user_id, r]));

  // hit the cron route
  const res = await fetch(`${BASE_URL}/api/public/cron/settle-rounds`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: ANON_KEY },
    body: "{}",
  });
  const body = (await res.json()) as {
    ok: boolean;
    processed: number;
    results: Array<{ storyId: string; settled?: boolean; winnerBranchId?: string; error?: string }>;
  };
  log(res.ok, `cron POST returned ${res.status}`, body);
  const ours = body.results?.find((r) => r.storyId === storyId);
  log(!!ours, "cron processed our story", body);
  log(ours?.settled === true, "cron reported settled: true", ours);
  log(ours?.winnerBranchId === p2, `winner is p2 (highest stake)`, ours);

  // re-read branches
  const branches = await admin
    .from("branches")
    .select("id,is_canon,is_proposal,ord")
    .in("id", [p1, p2]);
  const bMap = new Map(branches.data!.map((b) => [b.id, b]));
  log(
    bMap.get(p2)?.is_canon === true && bMap.get(p2)?.is_proposal === false && bMap.get(p2)?.ord === 2,
    "p2 flipped to canon with ord=2",
    bMap.get(p2),
  );
  log(
    bMap.get(p1)?.is_canon === false && bMap.get(p1)?.is_proposal === true,
    "p1 unchanged",
    bMap.get(p1),
  );

  // re-read stakes
  const stakes = await admin
    .from("stakes")
    .select("user_id,status,payout,settled_at")
    .eq("story_id", storyId);
  const sBy = new Map(stakes.data!.map((s) => [s.user_id, s]));
  log(sBy.get(S1.id)?.status === "lost" && !!sBy.get(S1.id)?.settled_at, "S1 stake = lost", sBy.get(S1.id));
  log(
    sBy.get(S2.id)?.status === "won" &&
      Number(sBy.get(S2.id)?.payout) === 100 &&
      !!sBy.get(S2.id)?.settled_at,
    "S2 stake = won, payout=100",
    sBy.get(S2.id),
  );

  // wallets after
  const wAfter = await admin
    .from("wallet_balances")
    .select("*")
    .in("user_id", [S1.id, S2.id]);
  const after = new Map(wAfter.data!.map((r) => [r.user_id, r]));

  const s1B = before.get(S1.id)!,
    s1A = after.get(S1.id)!;
  log(
    Number(s1A.pending) === Number(s1B.pending) - 30 &&
      Number(s1A.total_lost) === Number(s1B.total_lost) + 30,
    "S1 wallet: pending -30, total_lost +30",
    { before: s1B, after: s1A },
  );

  const s2B = before.get(S2.id)!,
    s2A = after.get(S2.id)!;
  log(
    Number(s2A.available) === Number(s2B.available) + 100 &&
      Number(s2A.pending) === Number(s2B.pending) - 50 &&
      Number(s2A.total_won) === Number(s2B.total_won) + 50,
    "S2 wallet: available +100, pending -50, total_won +50",
    { before: s2B, after: s2A },
  );

  // notifications
  const notifs = await admin
    .from("notifications")
    .select("user_id,kind,payload")
    .in("user_id", [A.id, S1.id, S2.id]);
  const byUser = (uid: string, kind: string) =>
    (notifs.data ?? []).filter((n) => n.user_id === uid && n.kind === kind);
  log(byUser(S1.id, "stake_lost").length === 1, "S1 got 1 stake_lost notif");
  log(byUser(S2.id, "stake_won").length === 1, "S2 got 1 stake_won notif");
  log(byUser(A.id, "round_settled").length === 1, "Author got 1 round_settled notif");

  // story closes_at advanced
  const { data: storyAfter } = await admin
    .from("stories")
    .select("closes_at")
    .eq("id", storyId)
    .single();
  const advanced = new Date(storyAfter!.closes_at!).getTime() - Date.now();
  log(
    advanced > 23 * 3600_000 && advanced < 25 * 3600_000,
    `story closes_at advanced ~24h (got ${(advanced / 3600_000).toFixed(2)}h)`,
  );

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
