import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { STYLES, FRAMINGS, MOODS } from "./visual-ladder";

export const listVisualsFn = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ branchId: z.string().min(1).max(200), userId: z.string().uuid().nullable() }).parse(d))
  .handler(async ({ data }) => {
    const { listVisuals } = await import("./visuals.server");
    // userId only marks the caller's own votes/renders; private fields are never returned
    return listVisuals(data.branchId, data.userId);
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
    style: z.enum(STYLES), framing: z.enum(FRAMINGS), mood: z.enum(MOODS),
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
    const q = context.supabase.from("drop_visual_votes");
    const { error } = data.vote
      ? await q.insert({ visual_id: data.visualId, user_id: context.userId })
      : await q.delete().eq("visual_id", data.visualId).eq("user_id", context.userId);
    if (error && error.code !== "23505") throw new Error("couldn't save your vote");
    return { ok: true };
  });
