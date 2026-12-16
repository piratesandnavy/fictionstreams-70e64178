import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { STYLES, MUSIC_MOODS, SCENE_MAX } from "./visual-ladder";
import { normalizeCast, CAST_MAX, CAST_NAME_MAX } from "./cast";

export const visualCastFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ branchId: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: branch, error } = await context.supabase
      .from("branches")
      .select("story_id, is_canon")
      .eq("id", data.branchId)
      .maybeSingle();
    if (error || !branch?.is_canon) throw new Error("this drop isn't available");
    const { data: story, error: storyError } = await context.supabase
      .from("stories")
      .select("story_cast")
      .eq("id", branch.story_id)
      .is("archived_at", null)
      .maybeSingle();
    if (storyError || !story) throw new Error("this story isn't available");
    return normalizeCast(story.story_cast);
  });

const target = z
  .object({
    branchId: z.string().min(1).max(200).optional(),
    storyId: z.string().min(1).max(200).optional(),
  })
  .refine((t) => !!t.branchId !== !!t.storyId);

/** Guests: every visual comes back locked, without media. */
export const listVisualsFn = createServerFn({ method: "GET" })
  .validator((d) => target.parse(d))
  .handler(async ({ data }) => {
    const { listVisuals, listStoryVisuals } = await import("./visuals.server");
    return data.branchId ? listVisuals(data.branchId, null) : listStoryVisuals(data.storyId!, null);
  });

/** Signed-in: media only for visuals the caller produced or unlocked. */
export const listMyVisualsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => target.parse(d))
  .handler(async ({ data, context }) => {
    const { listVisuals, listStoryVisuals } = await import("./visuals.server");
    return data.branchId
      ? listVisuals(data.branchId, context.userId)
      : listStoryVisuals(data.storyId!, context.userId);
  });

export const unlockVisualFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ visualId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { unlockVisual } = await import("./visuals.server");
    return unlockVisual(context.userId, data.visualId);
  });

export const visualCooldownFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { getCooldown } = await import("./visuals.server");
    const s = await getCooldown(context.userId);
    return {
      locked: s.locked,
      readyAt: s.readyAt,
      remaining: Number.isFinite(s.remaining) ? s.remaining : 99,
    };
  });

export const createVisualFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        branchId: z.string().min(1).max(200),
        kind: z.enum(["panel", "storyboard", "video"]),
        panelCount: z.union([z.literal(2), z.literal(3)]).default(2),
        panelDirections: z
          .array(z.string().max(SCENE_MAX * 2))
          .max(3)
          .default([]),
        style: z.enum(STYLES),
        deckId: z.string().uuid().optional(),
        scene: z
          .string()
          .max(SCENE_MAX * 2)
          .default(""),
        characters: z.array(z.string().max(CAST_NAME_MAX)).max(CAST_MAX).optional(),
        music: z.enum(MUSIC_MOODS).default("none"),
        voice: z.boolean().default(false),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { createVisual } = await import("./visuals.server");
    const { assertAllowed } = await import("./moderation.server");
    await assertAllowed([data.scene, ...data.panelDirections], "visual");
    try {
      return await createVisual(context.userId, data);
    } catch (e) {
      console.error("createVisual failed", e);
      throw new Error(
        e instanceof Error && e.message.length < 120 ? e.message : "couldn't create the visual",
      );
    }
  });

export const refreshVideoFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ visualId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { refreshVideo } = await import("./visuals.server");
    return refreshVideo(context.userId, data.visualId);
  });

export const voteVisualFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ visualId: z.string().uuid(), vote: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { voteVisual } = await import("./visuals.server");
    await voteVisual(context.userId, data.visualId, data.vote);
    return { ok: true };
  });
