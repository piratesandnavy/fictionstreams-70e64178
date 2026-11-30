import { expect, test } from "bun:test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { mkdirSync, writeFileSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";

// Uses isolated throwaway accounts and stories; never changes a real reader's wallet.
const url = process.env["SUPABASE_URL"];
const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
const publicKey = process.env["SUPABASE_PUBLISHABLE_KEY"];

test.skipIf(!url || !key || !publicKey)("database voting, deadline, quorum, ties, pooled payouts, and repeat settlement", async () => {
  if (!url || !key || !publicKey) return;
  const client = (apiKey: string) => createClient(url, apiKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (apiKey.startsWith("sb_") && headers.get("Authorization") === `Bearer ${apiKey}`) headers.delete("Authorization");
      headers.set("apikey", apiKey);
      return fetch(input, { ...init, headers });
    } },
  });
  const admin = client(key);
  const id = `vote-check-${crypto.randomUUID()}`;
  const a = `${id}-a`, b = `${id}-b`;
  const users: Array<{ id: string; api: SupabaseClient }> = [];
  const ok = <T,>(response: { data: T; error: { message: string } | null }): T => {
    if (response.error) throw new Error(response.error.message);
    return response.data;
  };
  try {
    for (let i = 0; i < 7; i++) {
      const email = `${id}-${i}@example.com`, password = crypto.randomUUID();
      const created = ok(await admin.auth.admin.createUser({ email, password, email_confirm: true })).user;
      if (!created) throw new Error("Test account unavailable");
      const api = client(publicKey);
      users.push({ id: created.id, api });
      ok(await admin.from("profiles").update({ handle: `@check${id.slice(-8)}${i}` }).eq("id", created.id));
      const signed = ok(await api.auth.signInWithPassword({ email, password }));
      if (i === 1 && signed.session && process.env["VOTING_BROWSER_CHECK"] === "1") {
        mkdirSync("/tmp/browser/votes", { recursive: true });
        writeFileSync("/tmp/browser/votes/test-session.json", JSON.stringify({ session: signed.session, storyId: id, storageKey: `sb-${new URL(url).hostname.split(".")[0]}-auth-token` }), { mode: 0o600 });
      }
    }
    const owner = users[0], first = users[1], second = users[2], third = users[3];
    if (!owner || !first || !second || !third) throw new Error("Missing test accounts");
    ok(await admin.from("stories").insert({ id, title: "Voting check", tagline: "An isolated voting and betting check", author_id: owner.id, status: "live" }));
    ok(await admin.from("seasons").insert({ id: `${id}-s01`, story_id: id, number: "01", title: "season one", status: "live", ord: 1 }));
    ok(await admin.from("branches").insert([
      { id: `${id}-opening`, story_id: id, text: "A door opened at the end of the corridor.", author_id: owner.id, is_canon: true, is_proposal: false, ord: 1 },
      { id: a, story_id: id, text: "Beyond the door, the garden was full of birds.", author_id: owner.id, is_proposal: true, is_canon: false, ord: 0 },
      { id: b, story_id: id, text: "Beyond the door, a ship waited in the dark.", author_id: owner.id, is_proposal: true, is_canon: false, ord: 0 },
    ]));
    const clock = async (future: boolean) => ok(await admin.from("stories").update({ closes_at: new Date(Date.now() + (future ? 3600000 : -60000)).toISOString() }).eq("id", id));
    await clock(true);
    if (process.env["VOTING_BROWSER_CHECK"] === "1") {
      execFileSync("python3", ["scripts/voting-economy.browser.py"], { stdio: "inherit", timeout: 90000 });
      // Refund the browser's isolated test bet before the payout assertions.
      ok(await admin.from("stakes").update({ status: "refunded", settled_at: new Date().toISOString() }).eq("story_id", id).eq("status", "pending"));
    }
    const vote = async (index: number, branchId: string) => {
      const user = users[index];
      if (!user) throw new Error("Missing voter");
      return ok(await user.api.rpc("cast_story_vote", { p_story_id: id, p_branch_id: branchId }));
    };
    await vote(1, a);
    await vote(1, b);
    await vote(1, b);
    const firstVotes = ok(await admin.from("story_votes").select("branch_id").eq("story_id", id).eq("user_id", first.id));
    expect(firstVotes).toHaveLength(1);
    expect(firstVotes[0]?.branch_id).toBe(b);
    const bypass = await owner.api.from("branches").update({ is_canon: true, is_proposal: false }).eq("id", b);
    expect(bypass.error).not.toBeNull();
    const wallet = async (uid: string) => ok(await admin.from("wallet_balances").select("available,pending,total_won").eq("user_id", uid).single());
    expect(Number((await wallet(first.id)).available)).toBe(1000);
    await clock(false);
    const expired = await first.api.rpc("cast_story_vote", { p_story_id: id, p_branch_id: a });
    expect(expired.error).not.toBeNull();
    await vote(2, a); // New readers can still vote while an expired round waits.
    expect(ok(await admin.rpc("settle_story_vote_round", { p_story_id: id })).settled).toBe(false);
    await clock(true);
    await vote(1, a);
    const bet = async (index: number, branchId: string, amount: number) => {
      const user = users[index];
      if (!user) throw new Error("Missing bettor");
      return ok(await user.api.from("stakes").insert({ story_id: id, branch_id: branchId, user_id: user.id, amount }).select("id").single());
    };
    // The eventual losing branch has MORE stars: money must never elect canon.
    const betA = await bet(1, a, 100), betB = await bet(2, a, 300), losing = await bet(4, b, 600);
    let tallies = ok(await admin.rpc("proposal_vote_tallies", { p_story_id: id }));
    expect(Number(tallies.find((t: { branch_id: string }) => t.branch_id === b)?.voter_count)).toBe(0);
    expect(ok(await admin.rpc("settle_story_vote_round", { p_story_id: id, p_early: true })).settled).toBe(false);
    await vote(3, a);
    await vote(4, b); await vote(5, b); await vote(6, b);
    expect(ok(await admin.rpc("settle_story_vote_round", { p_story_id: id, p_early: true })).tied).toBe(true);
    await vote(6, a);
    tallies = ok(await admin.rpc("proposal_vote_tallies", { p_story_id: id }));
    const leader = tallies.find((t: { branch_id: string }) => t.branch_id === a);
    const richerBranch = tallies.find((t: { branch_id: string }) => t.branch_id === b);
    expect(Number(leader?.voter_count)).toBe(4);
    expect(Number(richerBranch?.voter_count)).toBe(2);
    expect(Number(leader?.total_stake)).toBe(400);
    expect(Number(richerBranch?.total_stake)).toBe(600);
    await clock(false);
    const result = ok(await admin.rpc("settle_story_vote_round", { p_story_id: id }));
    expect(result.settled).toBe(true);
    expect(result.winnerBranchId).toBe(a);
    const payouts = ok(await admin.from("stakes").select("id,payout,status").in("id", [betA.id, betB.id, losing.id]));
    expect(Number(payouts.find((s: { id: string }) => s.id === betA.id)?.payout)).toBe(250);
    expect(Number(payouts.find((s: { id: string }) => s.id === betB.id)?.payout)).toBe(750);
    expect(Number(payouts.find((s: { id: string }) => s.id === losing.id)?.payout)).toBe(0);
    expect(Number((await wallet(first.id)).available)).toBe(1150);
    expect(Number((await wallet(second.id)).available)).toBe(1450);
    expect(Number((await wallet(first.id)).pending)).toBe(0);
    expect(ok(await admin.rpc("settle_story_vote_round", { p_story_id: id, p_early: true })).settled).toBe(false);
    expect(Number((await wallet(first.id)).available)).toBe(1150);
    const elected = ok(await admin.from("branches").select("id,is_canon").in("id", [a, b]));
    expect(elected.find((branch: { id: string }) => branch.id === a)?.is_canon).toBe(true);
    expect(elected.find((branch: { id: string }) => branch.id === b)?.is_canon).toBe(false);
    ok(await admin.from("branches").insert({ id: `${id}-next`, story_id: id, text: "The garden fell silent.", author_id: owner.id, is_proposal: true }));
    tallies = ok(await admin.rpc("proposal_vote_tallies", { p_story_id: id }));
    expect(Number(tallies[0]?.voter_count)).toBe(0);
    expect((await client(publicKey).rpc("cast_story_vote", { p_story_id: id, p_branch_id: `${id}-next` })).error).not.toBeNull();
  } finally {
    await admin.from("stakes").delete().eq("story_id", id);
    await admin.from("story_votes").delete().eq("story_id", id);
    await admin.from("branches").delete().eq("story_id", id);
    await admin.from("seasons").delete().eq("story_id", id);
    await admin.from("stories").delete().eq("id", id);
    for (const user of users) await admin.auth.admin.deleteUser(user.id);
    if (process.env["VOTING_BROWSER_CHECK"] === "1") {
      try { unlinkSync("/tmp/browser/votes/test-session.json"); } catch { /* No session was written. */ }
    }
  }
}, 180000);