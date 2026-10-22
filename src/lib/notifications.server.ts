// Server-only helpers for emitting notifications and dispatching push.
// Import from server functions only (filename ends in .server.ts).
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type EmitKind =
  | "branch_canon"
  | "follow"
  | "reaction"
  | "reply"
  | "round_settled"
  | "stake_lost"
  | "stake_won"
  | "system"
  | "collab_invite"
  | "collab_accepted"
  | "invite_pending"
  | "season_opened"
  | "vote_opened"
  | "vote_resolved"
  | "publish_live"
  | "mention";

export type EmitOptions = {
  userId: string;
  kind: EmitKind;
  title: string;
  body?: string | null;
  /** Path within the app, e.g. "/s/abc" or "/invite/xyz". */
  deeplink?: string;
  storyId?: string;
  actor?: string;
  /** Extra structured data (passed through to push payload). */
  extra?: Record<string, unknown>;
  priority?: "low" | "normal" | "high";
};

/**
 * Single insert point for all notifications.
 * Writes a row to `public.notifications`, then fans out to push transports.
 * Push failures never throw — in-app notification always lands.
 */
export async function emitNotification(opts: EmitOptions): Promise<void> {
  const payload: Record<string, unknown> = {
    ...(opts.extra ?? {}),
    story_id: opts.storyId,
    actor: opts.actor,
    deeplink: opts.deeplink,
    priority: opts.priority ?? "normal",
  };

  const { error } = await supabaseAdmin.from("notifications").insert({
    user_id: opts.userId,
    kind: opts.kind,
    title: opts.title,
    body: opts.body ?? null,
    payload: payload as never,
  });
  if (error) {
    // Surface DB error — caller decides whether to fail the parent op.
    throw new Error(`notifications.emit: ${error.message}`);
  }

  // Fire-and-forget push dispatch.
  try {
    await dispatchPush(opts);
  } catch (e) {
    // Log but never fail the parent operation on push errors.
    // eslint-disable-next-line no-console
    console.warn("[notifications] push dispatch failed:", e);
  }
}

async function dispatchPush(opts: EmitOptions): Promise<void> {
  // Honor per-user preferences.
  const { data: prefRow } = await supabaseAdmin
    .from("notification_preferences")
    .select("push_enabled, prefs")
    .eq("user_id", opts.userId)
    .maybeSingle();

  if (prefRow) {
    if (prefRow.push_enabled === false) return;
    const prefs = (prefRow.prefs ?? {}) as Record<string, boolean>;
    if (prefs[opts.kind] === false) return;
  }

  const { data: devices } = await supabaseAdmin
    .from("user_devices")
    .select("platform, expo_push_token, web_push_subscription")
    .eq("user_id", opts.userId)
    .eq("enabled", true);

  if (!devices || devices.length === 0) return;

  const expoTokens = devices
    .filter((d) => (d.platform === "ios" || d.platform === "android") && d.expo_push_token)
    .map((d) => d.expo_push_token as string);

  if (expoTokens.length > 0) {
    await sendExpoPush(expoTokens, opts);
  }

  // Web Push delivery is configured via VAPID secrets; if missing, only
  // in-app notification + Expo native are used. (Hook left for parity.)
}

async function sendExpoPush(tokens: string[], opts: EmitOptions): Promise<void> {
  const messages = tokens.map((to) => ({
    to,
    title: opts.title,
    body: opts.body ?? "",
    sound: "default",
    priority: opts.priority === "high" ? "high" : "default",
    channelId: opts.kind,
    data: {
      kind: opts.kind,
      deeplink: opts.deeplink,
      storyId: opts.storyId,
      actor: opts.actor,
      ...(opts.extra ?? {}),
    },
  }));

  const res = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Accept-encoding": "gzip, deflate",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(messages),
  });

  if (!res.ok) {
    // eslint-disable-next-line no-console
    console.warn("[notifications] expo push HTTP", res.status, await res.text().catch(() => ""));
    return;
  }

  // Parse for invalid tokens → soft-disable those devices.
  try {
    const json = (await res.json()) as { data?: Array<{ status: string; details?: { error?: string } }> };
    const data = json.data ?? [];
    const invalid: string[] = [];
    data.forEach((entry, i) => {
      if (entry.status === "error") {
        const code = entry.details?.error;
        if (code === "DeviceNotRegistered" || code === "InvalidCredentials") {
          invalid.push(tokens[i]);
        }
      }
    });
    if (invalid.length) {
      await supabaseAdmin
        .from("user_devices")
        .update({ enabled: false })
        .in("expo_push_token", invalid);
    }
  } catch {
    // Ignore parse errors — push best-effort.
  }
}
