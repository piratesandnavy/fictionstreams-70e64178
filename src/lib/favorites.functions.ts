import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const input = (d: unknown) => z.object({ storyId: z.string().min(1).max(120) }).parse(d);

export const isFavoriteFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(input)
  .handler(async ({ data, context }) => {
    const { data: row } = await context.supabase
      .from("follows").select("story_id")
      .eq("follower_id", context.userId).eq("story_id", data.storyId).maybeSingle();
    return !!row;
  });

export const favoriteStoryFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(input)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("favorite_story", { _story_id: data.storyId });
    if (error) throw new Error(error.message.includes("100") ? "You need 100★ to favorite" : "Could not favorite this story");
    return true;
  });

export const unfavoriteStoryFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(input)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("follows").delete()
      .eq("follower_id", context.userId).eq("story_id", data.storyId);
    if (error) throw new Error("Could not remove favorite");
    return false;
  });
