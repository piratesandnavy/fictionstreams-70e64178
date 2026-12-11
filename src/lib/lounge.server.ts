import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { z } from "zod";
import type { loungeReadInput } from "./lounge";

export async function readLounge(
  client: SupabaseClient<Database>,
  input: z.infer<typeof loungeReadInput>,
) {
  let query = client
    .from("lounge_messages")
    .select(
      "id, branch_id, text, emotion, created_at, profiles!lounge_messages_author_id_fkey(handle, hue)",
      { count: "exact" },
    )
    .eq("story_id", input.storyId);
  if (input.branchId) query = query.eq("branch_id", input.branchId);
  const [messages, reactions] = await Promise.all([
    query
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(input.page * 50, input.page * 50 + 49),
    client.rpc("lounge_reaction_counts", { p_story_id: input.storyId }),
  ]);
  if (messages.error || reactions.error) throw new Error("Couldn't load The Lounge. Please retry.");
  return {
    messages: (messages.data ?? []).map((m) => ({
      id: m.id,
      branchId: m.branch_id,
      text: m.text,
      emotion: m.emotion,
      createdAt: m.created_at,
      handle: m.profiles?.handle ?? "reader",
      hue: m.profiles?.hue ?? "",
    })),
    reactions: reactions.data ?? [],
    total: messages.count ?? 0,
  };
}
