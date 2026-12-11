import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getMyStoryVoteFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input) => z.object({ storyId: z.string().min(1).max(120) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: canon, error: canonError } = await context.supabase.from("branches").select("id").eq("story_id", data.storyId).eq("is_canon", true).order("ord", { ascending: false }).limit(1);
    if (canonError) throw new Error(canonError.message);
    const { data: vote, error } = await context.supabase.from("story_votes").select("branch_id").eq("story_id", data.storyId).eq("round_key", canon?.[0]?.id ?? "__genesis__").eq("user_id", context.userId).maybeSingle();
    if (error) throw new Error(error.message);
    return vote?.branch_id ?? null;
  });

export const castStoryVoteFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) => z.object({ storyId: z.string().min(1).max(120), branchId: z.string().min(1).max(120) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: branchId, error } = await context.supabase.rpc("cast_story_vote", { p_story_id: data.storyId, p_branch_id: data.branchId });
    if (error) throw new Error(error.message);
    return branchId;
  });

export const withdrawStoryVoteFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ storyId: z.string().min(1).max(120), branchId: z.string().min(1).max(120) }).parse(input))
  .handler(async ({ data, context }): Promise<string | null> => {
    const { data: branchId, error } = await context.supabase.rpc("withdraw_story_vote", { p_story_id: data.storyId, p_branch_id: data.branchId });
    if (error) throw new Error(error.message);
    return branchId;
  });