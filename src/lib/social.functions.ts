import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type NotificationKind =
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

export type SocialState = {
  follows: { authorId: string; handle: string }[];
  notifications: {
    id: string;
    kind: NotificationKind;
    title: string;
    body: string | null;
    storyId: string | null;
    actor: string | null;
    deeplink: string | null;
    createdAt: string;
    readAt: string | null;
  }[];
};

export const getSocialFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SocialState> => {
    const { supabase, userId } = context;
    const [followsRes, notifsRes] = await Promise.all([
      supabase.from("author_follows").select("author_id").eq("follower_id", userId),
      supabase
        .from("notifications")
        .select("id,kind,title,body,payload,read_at,created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    if (followsRes.error) throw new Error(followsRes.error.message);
    if (notifsRes.error) throw new Error(notifsRes.error.message);

    const authorIds = (followsRes.data ?? []).map((r) => r.author_id);
    let handleMap: Record<string, string> = {};
    if (authorIds.length) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("id,handle")
        .in("id", authorIds);
      handleMap = Object.fromEntries((profs ?? []).map((p) => [p.id, p.handle ?? "@anon"]));
    }

    return {
      follows: authorIds.map((id) => ({ authorId: id, handle: handleMap[id] ?? "@anon" })),
      notifications: (notifsRes.data ?? []).map((n) => {
        const payload = (n.payload ?? {}) as { story_id?: string; actor?: string; deeplink?: string };
        return {
          id: n.id,
          kind: n.kind as NotificationKind,
          title: n.title,
          body: n.body,
          storyId: payload.story_id ?? null,
          actor: payload.actor ?? null,
          deeplink: payload.deeplink ?? (payload.story_id ? `/s/${payload.story_id}` : null),
          createdAt: n.created_at,
          readAt: n.read_at,
        };
      }),
    };
  });

export const toggleFollowFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ handle: z.string().min(2).max(40) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const handle = data.handle.startsWith("@") ? data.handle.toLowerCase() : `@${data.handle.toLowerCase()}`;

    // Resolve handle → author profile id.
    const { data: prof, error: profErr } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("handle", handle)
      .maybeSingle();
    if (profErr) throw new Error(profErr.message);
    if (!prof) throw new Error("author not found");
    if (prof.id === userId) throw new Error("can't back yourself");

    // If already following, unfollow.
    const { data: existing } = await supabase
      .from("author_follows")
      .select("author_id")
      .eq("follower_id", userId)
      .eq("author_id", prof.id)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from("author_follows")
        .delete()
        .eq("follower_id", userId)
        .eq("author_id", prof.id);
      if (error) throw new Error(error.message);
      return { following: false, handle };
    }

    const { error: insErr } = await supabase
      .from("author_follows")
      .insert({ follower_id: userId, author_id: prof.id });
    if (insErr) throw new Error(insErr.message);
    return { following: true, handle };
  });

export const addNotificationFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({
        kind: z.enum([
          "branch_canon",
          "follow",
          "reaction",
          "reply",
          "round_settled",
          "stake_lost",
          "stake_won",
          "system",
        ]),
        title: z.string().min(1).max(200),
        body: z.string().max(500).optional(),
        storyId: z.string().max(120).optional(),
        actor: z.string().max(80).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { emitNotification } = await import("@/lib/notifications.server");
    await emitNotification({
      userId,
      kind: data.kind,
      title: data.title,
      body: data.body,
      storyId: data.storyId,
      actor: data.actor,
      deeplink: data.storyId ? `/s/${data.storyId}` : undefined,
    });
    return { ok: true };
  });

export const markAllReadFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", userId)
      .is("read_at", null);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
