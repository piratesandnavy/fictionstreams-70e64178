import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { STYLES, SCENE_MAX } from "./visual-ladder";

const target = z.object({ branchId: z.string().min(1).max(200).optional(), storyId: z.string().min(1).max(200).optional() })
  .refine((t) => !!t.branchId !== !!t.storyId);

/** Guests: every visual comes back locked, without media. */
export const listVisualsFn = createServerFn({ method: "GET" })
  .inputValidator((d) => target.parse(d))
  .handler(async ({ data }) => {
    const { listVisuals, listStoryVisuals } = await import("./visuals.server");
    return data.branchId ? listVisuals(data.branchId, null) : listStoryVisuals(data.storyId!, null);
  });

/** Signed-in: media only for visuals the caller produced or unlocked. */
export const listMyVisualsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => target.parse(d))
  .handler(async ({ data, context }) => {
    const { listVisuals, listStoryVisuals } = await import("./visuals.server");
    return data.branchId ? listVisuals(data.branchId, context.userId) : listStoryVisuals(data.storyId!, context.userId);
  });

export const unlockVisualFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ visualId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { unlockVisual } = await import("./visuals.server");
    return unlockVisual(context.userId, data.visualId);
  });

export const visualCooldownFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { getCooldown } = await import("./visuals.server");
    const s = await getCooldown(context.userId);
    return { locked: s.locked, readyAt: s.readyAt, remaining: Number.isFinite(s.remaining) ? s.remaining : 99 };
  });

export const createVisualFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    branchId: z.string().min(1).max(200),
    kind: z.enum(["panel", "video"]),
    style: z.enum(STYLES), scene: z.string().max(SCENE_MAX * 2).default(""),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { createVisual } = await import("./visuals.server");
    try {
      return await createVisual(context.userId, data);
    } catch (e) {
      console.error("createVisual failed", e);
      throw new Error(e instanceof Error && e.message.length < 120 ? e.message : "couldn't create the visual");
    }
  });

export const refreshVideoFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ visualId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { refreshVideo } = await import("./visuals.server");
    return refreshVideo(context.userId, data.visualId);
  });

export const voteVisualFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ visualId: z.string().uuid(), vote: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { voteVisual } = await import("./visuals.server");
    await voteVisual(context.userId, data.visualId, data.vote);
    return { ok: true };
  });
