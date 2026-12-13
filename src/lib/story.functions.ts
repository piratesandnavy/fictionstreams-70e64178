import { normalizeCast } from "./cast";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { ART_STYLE_IDS } from "./art-styles";

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export const createStoryFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) =>
    z
      .object({
        title: z.string().trim().min(3).max(80),
        tagline: z.string().trim().min(8).max(160),
        synopsis: z.string().trim().max(500).optional(),
        gradient: z.string().min(3).max(160),
        coverUrl: z.string().trim().min(1).max(500).optional(),
        coverStyle: z.enum(ART_STYLE_IDS).optional(),
        openingBeat: z.string().trim().min(10).max(280),
        tags: z.array(z.string().min(1).max(32)).min(1).max(3),
        cadenceHours: z.number().min(0.25).max(24 * 14),
        cast: z.array(z.object({ name: z.string().max(40), anchor: z.string().max(60) })).max(6).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    if (data.coverStyle) {
      const { assertArtStyleAccess } = await import("./art-style-access.server");
      await assertArtStyleAccess(userId, data.coverStyle);
    }

    // Confirm profile + handle exist (validate_handle trigger enforces format on profile updates;
    // here we just want a friendly error before the insert).
    const { data: profile, error: profErr } = await supabaseAdmin
      .from("profiles")
      .select("id, handle")
      .eq("id", userId)
      .maybeSingle();
    if (profErr) throw new Error(profErr.message);
    if (!profile?.handle) {
      throw new Error("pick a handle before starting a story");
    }

    // Build a unique id with collision suffix.
    const base = slugify(data.title) || `story-${Date.now()}`;
    let id = base;
    for (let i = 0; i < 6; i++) {
      const { data: exists } = await supabaseAdmin
        .from("stories")
        .select("id")
        .eq("id", id)
        .maybeSingle();
      if (!exists) break;
      id = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    }

    const { error: storyErr } = await supabaseAdmin.from("stories").insert({
      id,
      title: data.title,
      tagline: data.tagline,
      synopsis: data.synopsis ?? data.tagline,
      author_id: userId,
      gradient: data.gradient,
      cover_url: data.coverUrl ?? null,
      cover_style: data.coverStyle ?? null,
      status: "new",
      tags: data.tags,
      seasons_count: 1,
      // Clock starts when the first proposal arrives (start_round_clock trigger).
      closes_at: null,
      cadence_hours: data.cadenceHours,
      contributors_count: 1,
      stakes_display: "0",
      story_cast: normalizeCast(data.cast ?? []),
    });
    if (storyErr) throw new Error(storyErr.message);

    const seasonId = `${id}-s01`;
    const { error: seasonErr } = await supabaseAdmin.from("seasons").insert({
      id: seasonId,
      story_id: id,
      number: "01",
      title: "season one",
      status: "live",
      ord: 1,
    });
    if (seasonErr) {
      await supabaseAdmin.from("stories").delete().eq("id", id);
      throw new Error(seasonErr.message);
    }

    const branchId = `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const { error: branchErr } = await supabaseAdmin.from("branches").insert({
      id: branchId,
      story_id: id,
      season_id: seasonId,
      parent_branch_id: null,
      text: data.openingBeat,
      author_id: userId,
      weight: "high",
      is_canon: true,
      is_proposal: false,
      vote_pct: 100,
      ord: 1,
    });
    if (branchErr) {
      await supabaseAdmin.from("stories").delete().eq("id", id);
      throw new Error(branchErr.message);
    }

    return { id, branchId };
  });

export const proposeBranchFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) =>
    z
      .object({
        storyId: z.string().min(1).max(120),
        text: z.string().min(1).max(2000),
        beat: z.string().max(64).optional(),
        parentBranchId: z.string().max(120).optional(),
        seasonId: z.string().max(120).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const id = `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const { error } = await supabase.from("branches").insert({
      id,
      story_id: data.storyId,
      season_id: data.seasonId ?? null,
      parent_branch_id: data.parentBranchId ?? null,
      text: data.text,
      author_id: userId,
      weight: "mid",
      beat: data.beat ?? null,
      is_proposal: true,
      is_canon: false,
      vote_pct: 1,
    });
    if (error) throw new Error(error.message);
    return { id };
  });

export const getProposalTalliesFn = createServerFn({ method: "GET" })
  .validator((input) =>
    z.object({ storyId: z.string().min(1).max(120) }).parse(input),
  )
  .handler(async ({ data }) => {
    const { profilePublicClient } = await import("./profile-public.server");
    const { data: rows, error } = await profilePublicClient().rpc("proposal_vote_tallies", { p_story_id: data.storyId });
    if (error) throw new Error(error.message);
    return (rows ?? []).map((row) => ({ branchId: row.branch_id, totalStake: Number(row.total_stake), stakerCount: Number(row.staker_count), voterCount: Number(row.voter_count) }));
  });

export const markCanonFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) =>
    z
      .object({
        storyId: z.string().min(1).max(120),
        winnerBranchId: z.string().min(1).max(120).optional(),
        autoPick: z.boolean().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { data: story, error } = await context.supabase.from("stories").select("author_id").eq("id", data.storyId).maybeSingle();
    if (error) throw new Error(error.message);
    if (story?.author_id !== userId) throw new Error("not authorized");
    const { settleVoteRound } = await import("./round-settlement.server");
    const result = await settleVoteRound(data.storyId, true);
    if (!result.settled) throw new Error("Waiting for at least 3 votes and an untied leading branch");
    return { ok: true, winnerBranchId: result.winnerBranchId };
  });

// ---------- group "close round" vote ----------

const GENESIS_ROUND_KEY = "__genesis__";

async function getRoundKey(storyId: string): Promise<string> {
  const { data } = await supabaseAdmin
    .from("branches")
    .select("id")
    .eq("story_id", storyId)
    .eq("is_canon", true)
    .order("ord", { ascending: false })
    .limit(1);
  return data?.[0]?.id ?? GENESIS_ROUND_KEY;
}

async function computeTally(storyId: string, roundKey: string) {
  // votes: unique users who voted to close this round
  const { data: votes } = await supabaseAdmin
    .from("close_votes")
    .select("user_id")
    .eq("story_id", storyId)
    .eq("round_key", roundKey);
  const voters = new Set<string>((votes ?? []).map((v) => v.user_id));

  // contributors: unique authors of pending proposals in this round (parent_branch_id = roundKey)
  const { data: proposals } = await supabaseAdmin
    .from("branches")
    .select("author_id, parent_branch_id")
    .eq("story_id", storyId)
    .eq("is_proposal", true);
  const contribs = new Set<string>();
  for (const p of proposals ?? []) {
    const matches =
      roundKey === GENESIS_ROUND_KEY ? p.parent_branch_id == null : p.parent_branch_id === roundKey;
    if (matches && p.author_id) contribs.add(p.author_id);
  }
  // union with voters so y is never < x and never 0 if anyone voted
  for (const v of voters) contribs.add(v);
  return {
    votes: voters.size,
    contributors: contribs.size,
    voterIds: voters,
    contributorIds: contribs,
  };
}

export const getCloseVoteTallyFn = createServerFn({ method: "GET" })
  .validator((input) => z.object({ storyId: z.string().min(1).max(120) }).parse(input))
  .handler(async ({ data }) => {
    const roundKey = await getRoundKey(data.storyId);
    const t = await computeTally(data.storyId, roundKey);
    return { roundKey, votes: t.votes, contributors: t.contributors };
  });

export const castCloseVoteFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) => z.object({ storyId: z.string().min(1).max(120) }).parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const roundKey = await getRoundKey(data.storyId);

    // Idempotent insert.
    const { error: insErr } = await supabaseAdmin
      .from("close_votes")
      .insert({ story_id: data.storyId, round_key: roundKey, user_id: userId });
    if (insErr && !/duplicate key/i.test(insErr.message)) {
      throw new Error(insErr.message);
    }

    const tally = await computeTally(data.storyId, roundKey);
    const ratio = tally.contributors > 0 ? tally.votes / tally.contributors : 0;
    if (ratio <= 0.5) {
      return {
        votes: tally.votes,
        contributors: tally.contributors,
        voted: true,
        settled: false as const,
      };
    }

    const { settleVoteRound } = await import("./round-settlement.server");
    const result = await settleVoteRound(data.storyId, true);
    return { votes: tally.votes, contributors: tally.contributors, voted: true, settled: result.settled, ...("winnerBranchId" in result ? { winnerBranchId: result.winnerBranchId } : {}) };
  });


export const editFreshBranchFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) =>
    z.object({ branchId: z.string().min(1).max(120), text: z.string().trim().min(1).max(280) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { canEditBranch } = await import("./branch-grace");
    const { data: row, error } = await supabaseAdmin
      .from("branches")
      .select("id, author_id, is_proposal, is_canon, created_at")
      .eq("id", data.branchId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row || row.author_id !== context.userId || !row.is_proposal || row.is_canon) throw new Error("this branch can't be edited");
    const [{ count: votes }, { count: bets }] = await Promise.all([
      supabaseAdmin.from("story_votes").select("branch_id", { count: "exact", head: true }).eq("branch_id", row.id),
      supabaseAdmin.from("stakes").select("branch_id", { count: "exact", head: true }).eq("branch_id", row.id),
    ]);
    const ok = canEditBranch({ createdAtMs: new Date(row.created_at).getTime(), nowMs: Date.now(), hasVotesOrBets: (votes ?? 0) + (bets ?? 0) > 0 });
    if (!ok) throw new Error("editing closed — this branch is locked");
    const { error: upErr } = await supabaseAdmin.from("branches").update({ text: data.text }).eq("id", row.id);
    if (upErr) throw new Error(upErr.message);
    return { ok: true };
  });
