import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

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

export const markCanonFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({
        storyId: z.string().min(1).max(120),
        winnerBranchId: z.string().min(1).max(120),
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
      .eq("id", data.winnerBranchId)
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
      if (s.branch_id === data.winnerBranchId) {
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
    return { ok: true };
  });
