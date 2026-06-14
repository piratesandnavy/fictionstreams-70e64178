import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { emitNotification } from "@/lib/notifications.server";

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
  .inputValidator((input) =>
    z
      .object({
        title: z.string().trim().min(3).max(80),
        tagline: z.string().trim().min(8).max(160),
        synopsis: z.string().trim().max(500).optional(),
        gradient: z.string().min(3).max(160),
        coverUrl: z.string().trim().min(1).max(500).optional(),
        openingBeat: z.string().trim().min(10).max(280),
        tags: z.array(z.string().min(1).max(32)).min(1).max(3),
        cadenceHours: z.number().int().min(1).max(24 * 14),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;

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

    const closesAt = new Date(Date.now() + data.cadenceHours * 3600_000).toISOString();

    const { error: storyErr } = await supabaseAdmin.from("stories").insert({
      id,
      title: data.title.toLowerCase(),
      tagline: data.tagline.toLowerCase(),
      synopsis: data.synopsis ?? data.tagline,
      author_id: userId,
      gradient: data.gradient,
      cover_url: data.coverUrl ?? null,
      status: "new",
      tags: data.tags,
      seasons_count: 1,
      closes_at: closesAt,
      contributors_count: 1,
      stakes_display: "0",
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
  .inputValidator((input) =>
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
  .inputValidator((input) =>
    z.object({ storyId: z.string().min(1).max(120) }).parse(input),
  )
  .handler(async ({ data }) => {
    // Public: sum pending stakes per branch for this story.
    const { data: stakes, error } = await supabaseAdmin
      .from("stakes")
      .select("branch_id, user_id, amount")
      .eq("story_id", data.storyId)
      .eq("status", "pending");
    if (error) throw new Error(error.message);

    const tallies = new Map<string, { totalStake: number; stakers: Set<string> }>();
    for (const s of stakes ?? []) {
      const entry = tallies.get(s.branch_id) ?? { totalStake: 0, stakers: new Set<string>() };
      entry.totalStake += Number(s.amount);
      entry.stakers.add(s.user_id);
      tallies.set(s.branch_id, entry);
    }
    return Array.from(tallies.entries()).map(([branchId, v]) => ({
      branchId,
      totalStake: v.totalStake,
      stakerCount: v.stakers.size,
    }));
  });

export const markCanonFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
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
    // Verify caller owns the story.
    const { data: story, error: storyErr } = await supabaseAdmin
      .from("stories")
      .select("id,author_id")
      .eq("id", data.storyId)
      .maybeSingle();
    if (storyErr) throw new Error(storyErr.message);
    if (!story || story.author_id !== userId) throw new Error("not authorized");

    // Determine winner.
    let winnerBranchId = data.winnerBranchId;
    if (data.autoPick || !winnerBranchId) {
      const { data: stakes } = await supabaseAdmin
        .from("stakes")
        .select("branch_id, amount")
        .eq("story_id", data.storyId)
        .eq("status", "pending");
      const totals = new Map<string, number>();
      for (const s of stakes ?? []) {
        totals.set(s.branch_id, (totals.get(s.branch_id) ?? 0) + Number(s.amount));
      }
      // Fall back to any pending proposal if no stakes yet.
      if (totals.size === 0) {
        const { data: anyProp } = await supabaseAdmin
          .from("branches")
          .select("id")
          .eq("story_id", data.storyId)
          .eq("is_proposal", true)
          .order("created_at", { ascending: true })
          .limit(1);
        winnerBranchId = anyProp?.[0]?.id;
      } else {
        winnerBranchId = Array.from(totals.entries()).sort((a, b) => b[1] - a[1])[0][0];
      }
    }
    if (!winnerBranchId) throw new Error("no proposals to settle");

    // Compute next ord among canon branches for this story.
    const { data: existingCanon } = await supabaseAdmin
      .from("branches")
      .select("ord")
      .eq("story_id", data.storyId)
      .eq("is_canon", true)
      .order("ord", { ascending: false })
      .limit(1);
    const nextOrd = (existingCanon?.[0]?.ord ?? 0) + 1;

    // Flip winner to canon.
    const { error: winErr } = await supabaseAdmin
      .from("branches")
      .update({ is_canon: true, is_proposal: false, ord: nextOrd })
      .eq("id", winnerBranchId)
      .eq("story_id", data.storyId);
    if (winErr) throw new Error(winErr.message);

    // Settle pending stakes for this story.
    const { data: pending } = await supabaseAdmin
      .from("stakes")
      .select("id,branch_id,amount")
      .eq("story_id", data.storyId)
      .eq("status", "pending");
    const now = new Date().toISOString();
    for (const s of pending ?? []) {
      if (s.branch_id === winnerBranchId) {
        await supabaseAdmin
          .from("stakes")
          .update({ status: "won", payout: Number(s.amount) * 2, settled_at: now })
          .eq("id", s.id);
      } else {
        await supabaseAdmin
          .from("stakes")
          .update({ status: "lost", settled_at: now })
          .eq("id", s.id);
      }
    }
    return { ok: true, winnerBranchId };
  });
