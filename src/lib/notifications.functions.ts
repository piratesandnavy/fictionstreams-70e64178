import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const KINDS = [
  "branch_canon",
  "follow",
  "reaction",
  "reply",
  "round_settled",
  "stake_lost",
  "stake_won",
  "system",
  "collab_invite",
  "collab_accepted",
  "invite_pending",
  "season_opened",
  "vote_opened",
  "vote_resolved",
  "publish_live",
  "mention",
] as const;

/** Register or refresh a device for push delivery. */
export const registerDeviceFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({
        platform: z.enum(["ios", "android", "web"]),
        deviceId: z.string().min(1).max(200),
        expoPushToken: z.string().max(400).optional(),
        webPushSubscription: z.record(z.string(), z.unknown()).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("user_devices")
      .upsert(
        {
          user_id: userId,
          platform: data.platform,
          device_id: data.deviceId,
          expo_push_token: data.expoPushToken ?? null,
          web_push_subscription: (data.webPushSubscription ?? null) as never,
          enabled: true,
          last_seen_at: new Date().toISOString(),
        },
        { onConflict: "user_id,device_id" },
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const unregisterDeviceFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ deviceId: z.string().min(1).max(200) }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await supabase
      .from("user_devices")
      .update({ enabled: false })
      .eq("user_id", userId)
      .eq("device_id", data.deviceId);
    return { ok: true };
  });

/** Read the caller's preferences (auto-creates a default row on first read). */
export const getNotificationPreferencesFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data } = await supabase
      .from("notification_preferences")
      .select("push_enabled, quiet_hours_start, quiet_hours_end, prefs")
      .eq("user_id", userId)
      .maybeSingle();
    if (data) return data;
    // Insert default row so subsequent toggles update in place.
    const { data: inserted, error } = await supabase
      .from("notification_preferences")
      .insert({ user_id: userId })
      .select("push_enabled, quiet_hours_start, quiet_hours_end, prefs")
      .single();
    if (error) throw new Error(error.message);
    return inserted;
  });

export const updateNotificationPreferencesFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({
        push_enabled: z.boolean().optional(),
        quiet_hours_start: z.string().nullable().optional(),
        quiet_hours_end: z.string().nullable().optional(),
        prefs: z.record(z.enum(KINDS), z.boolean()).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // Merge prefs (jsonb) instead of overwriting.
    let merged: Record<string, boolean> | undefined;
    if (data.prefs) {
      const { data: existing } = await supabase
        .from("notification_preferences")
        .select("prefs")
        .eq("user_id", userId)
        .maybeSingle();
      const current = ((existing?.prefs ?? {}) as Record<string, boolean>) ?? {};
      merged = { ...current, ...data.prefs };
    }
    const patch: Record<string, unknown> = {};
    if (data.push_enabled !== undefined) patch.push_enabled = data.push_enabled;
    if (data.quiet_hours_start !== undefined) patch.quiet_hours_start = data.quiet_hours_start;
    if (data.quiet_hours_end !== undefined) patch.quiet_hours_end = data.quiet_hours_end;
    if (merged) patch.prefs = merged;

    const { error } = await supabase
      .from("notification_preferences")
      .upsert({ user_id: userId, ...patch }, { onConflict: "user_id" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
