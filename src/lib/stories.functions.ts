import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { fetchAllStories, fetchStoryById } from "./stories.server";
import { ART_STYLE_IDS } from "./art-styles";

export const listStoriesFn = createServerFn({ method: "GET" }).handler(async () => {
  return fetchAllStories();
});

export const getStoryFn = createServerFn({ method: "GET" })
  .validator((input) => z.object({ id: z.string().min(1).max(120) }).parse(input))
  .handler(async ({ data }) => {
    // Optional sign-in: only the author may open their own archived story.
    const { getRequest } = await import("@tanstack/react-start/server");
    const { requestUserId } = await import("./art-style-access.server");
    return fetchStoryById(data.id, await requestUserId(getRequest()));
  });

export const archiveStoryFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) =>
    z
      .object({
        storyId: z.string().min(1).max(120),
        archived: z.boolean(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: story, error: storyErr } = await supabaseAdmin
      .from("stories")
      .select("id, author_id, archived_at")
      .eq("id", data.storyId)
      .maybeSingle();
    if (storyErr) throw new Error(storyErr.message);
    if (!story) throw new Error("Story not found");
    if (story.author_id !== context.userId) throw new Error("Not your story");

    if (data.archived) {
      const { data: pending, error: pendErr } = await supabaseAdmin
        .from("stakes")
        .select("id")
        .eq("story_id", data.storyId)
        .eq("status", "pending")
        .limit(1);
      if (pendErr) throw new Error(pendErr.message);
      if (pending && pending.length > 0) {
        throw new Error("Resolve pending rounds before archiving.");
      }
    }

    const { error: updErr } = await supabaseAdmin
      .from("stories")
      .update({ archived_at: data.archived ? new Date().toISOString() : null })
      .eq("id", data.storyId);
    if (updErr) throw new Error(updErr.message);

    return { ok: true, archived: data.archived };
  });

export const updateStoryCoverFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) =>
    z
      .object({
        storyId: z.string().min(1).max(120),
        coverUrl: z.string().url().max(500).nullable(),
        coverStyle: z.enum(ART_STYLE_IDS).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: story, error: storyErr } = await supabaseAdmin
      .from("stories")
      .select("id, author_id")
      .eq("id", data.storyId)
      .maybeSingle();
    if (storyErr) throw new Error(storyErr.message);
    if (!story) throw new Error("Story not found");
    if (story.author_id !== context.userId) throw new Error("Not your story");
    if (data.coverStyle) {
      const { assertArtStyleAccess } = await import("./art-style-access.server");
      await assertArtStyleAccess(context.userId, data.coverStyle);
    }

    const { error: updErr } = await supabaseAdmin
      .from("stories")
      .update({ cover_url: data.coverUrl, ...(data.coverStyle ? { cover_style: data.coverStyle } : {}) })
      .eq("id", data.storyId);
    if (updErr) throw new Error(updErr.message);

    return { ok: true, coverUrl: data.coverUrl };
  });
