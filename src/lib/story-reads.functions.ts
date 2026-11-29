import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const recordStoryReadFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ storyId: z.string().min(1).max(120), branchId: z.string().min(1).max(120) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: count, error } = await context.supabase.rpc("record_story_read", {
      _story_id: data.storyId,
      _branch_id: data.branchId,
    });
    if (error) throw new Error("Could not record reading");
    return count;
  });