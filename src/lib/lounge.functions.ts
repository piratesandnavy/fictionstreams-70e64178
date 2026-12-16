import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { profilePublicClient } from "./profile-public.server";
import { readLounge } from "./lounge.server";
import { loungeReadInput, loungePostInput, loungeReactionInput } from "./lounge";

export const getPublicLounge = createServerFn({ method: "GET" })
  .inputValidator((input) => loungeReadInput.parse(input))
  .handler(({ data }) => readLounge(profilePublicClient(), data));
export const getMyLounge = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => loungeReadInput.parse(input))
  .handler(({ data, context }) => readLounge(context.supabase, data));
export const postLoungeMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => loungePostInput.parse(input))
  .handler(async ({ data, context }) => {
    const { assertAllowed } = await import("./moderation.server");
    await assertAllowed([data.text], "discussion");
    const { error } = await context.supabase
      .from("lounge_messages")
      .insert({
        story_id: data.storyId,
        branch_id: data.branchId,
        author_id: context.userId,
        text: data.text,
        emotion: data.emotion,
      });
    if (error) throw new Error("Couldn't send your message. Please retry.");
    return { ok: true };
  });
export const setLoungeReaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => loungeReactionInput.parse(input))
  .handler(async ({ data, context }) => {
    const result = data.remove
      ? await context.supabase
          .from("lounge_drop_reactions")
          .delete()
          .eq("branch_id", data.branchId)
          .eq("user_id", context.userId)
          .eq("kind", data.kind)
      : await context.supabase
          .from("lounge_drop_reactions")
          .upsert(
            {
              story_id: data.storyId,
              branch_id: data.branchId,
              user_id: context.userId,
              kind: data.kind,
            },
            { onConflict: "branch_id,user_id,kind", ignoreDuplicates: true },
          );
    if (result.error) throw new Error("Couldn't save your reaction. Please retry.");
    return { ok: true };
  });
