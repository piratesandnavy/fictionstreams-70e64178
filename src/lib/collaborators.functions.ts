import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type CollabRole = "co_author" | "editor" | "viewer";
export type InvitationStatus = "pending" | "accepted" | "declined" | "revoked" | "expired";

function genToken(): string {
  // 22 url-safe chars (~128 bits)
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(36).padStart(2, "0"))
    .join("")
    .slice(0, 22);
}

const inviteSchema = z.object({
  handle: z.string().trim().min(2).max(40).optional(),
  email: z.string().trim().email().max(200).optional(),
  role: z.enum(["co_author", "editor", "viewer"]).default("co_author"),
});

async function assertOwner(supabaseAdmin: any, storyId: string, userId: string) {
  const { data: story, error } = await supabaseAdmin
    .from("stories")
    .select("id, author_id, title, tagline, cover_url")
    .eq("id", storyId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!story) throw new Error("story not found");
  if (story.author_id !== userId) throw new Error("not your story");
  return story;
}

export const inviteCollaboratorsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) =>
    z
      .object({
        storyId: z.string().min(1).max(120),
        invites: z.array(inviteSchema).min(1).max(10),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { userId } = context;
    const story = await assertOwner(supabaseAdmin, data.storyId, userId);

    const { data: inviterProfile } = await supabaseAdmin
      .from("profiles")
      .select("handle")
      .eq("id", userId)
      .maybeSingle();
    const inviterHandle = inviterProfile?.handle ?? "@someone";

    const results: { token: string; handle?: string; email?: string; role: CollabRole; status: string }[] = [];

    for (const inv of data.invites) {
      const handle = inv.handle
        ? inv.handle.startsWith("@")
          ? inv.handle.toLowerCase()
          : `@${inv.handle.toLowerCase()}`
        : null;
      const email = inv.email?.toLowerCase() ?? null;
      // Neither handle nor email = an open invite link the creator shares themselves.

      // Resolve handle → user id, when possible.
      let inviteeUserId: string | null = null;
      if (handle) {
        const { data: prof } = await supabaseAdmin
          .from("profiles")
          .select("id")
          .eq("handle", handle)
          .maybeSingle();
        if (prof) inviteeUserId = prof.id;
      }

      const token = genToken();
      const { error: insErr } = await supabaseAdmin.from("story_invitations").insert({
        story_id: data.storyId,
        invited_by: userId,
        invitee_email: email,
        invitee_handle: handle,
        invitee_user_id: inviteeUserId,
        role: inv.role,
        token,
        status: "pending",
      });
      if (insErr) {
        results.push({ token, handle: handle ?? undefined, email: email ?? undefined, role: inv.role, status: `error:${insErr.message}` });
        continue;
      }

      // In-app + push notification for known users.
      if (inviteeUserId) {
        const { emitNotification } = await import("@/lib/notifications.server");
        await emitNotification({
          userId: inviteeUserId,
          kind: "collab_invite",
          title: `${inviterHandle} invited you to co-write "${story.title}"`,
          body: `tap to accept and join as ${inv.role.replace("_", "-")}.`,
          deeplink: `/invite/${token}`,
          storyId: data.storyId,
          actor: inviterHandle,
          extra: { token },
          priority: "high",
        });
      }

      // Email delivery is queued in a follow-up when the workspace verifies
      // a sender domain. For now, surface the copyable link in the UI.

      results.push({ token, handle: handle ?? undefined, email: email ?? undefined, role: inv.role, status: "pending" });
    }

    return { invites: results };
  });

export const listCollaboratorsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input) => z.object({ storyId: z.string().min(1).max(120) }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertOwner(supabaseAdmin, data.storyId, context.userId);

    const [colRes, invRes] = await Promise.all([
      supabaseAdmin
        .from("story_collaborators")
        .select("id,user_id,role,created_at")
        .eq("story_id", data.storyId)
        .order("created_at", { ascending: true }),
      supabaseAdmin
        .from("story_invitations")
        .select("id,invitee_handle,invitee_email,role,token,status,expires_at,created_at")
        .eq("story_id", data.storyId)
        .order("created_at", { ascending: false }),
    ]);
    if (colRes.error) throw new Error(colRes.error.message);
    if (invRes.error) throw new Error(invRes.error.message);

    const userIds = (colRes.data ?? []).map((r) => r.user_id);
    let handles: Record<string, { handle: string; hue: string }> = {};
    if (userIds.length) {
      const { data: profs } = await supabaseAdmin
        .from("profiles")
        .select("id,handle,hue")
        .in("id", userIds);
      handles = Object.fromEntries(
        (profs ?? []).map((p) => [p.id, { handle: p.handle ?? "@anon", hue: p.hue ?? "bg-amber-200" }]),
      );
    }

    return {
      collaborators: (colRes.data ?? []).map((c) => ({
        id: c.id,
        userId: c.user_id,
        role: c.role as CollabRole,
        handle: handles[c.user_id]?.handle ?? "@anon",
        hue: handles[c.user_id]?.hue ?? "bg-amber-200",
        createdAt: c.created_at,
      })),
      invitations: (invRes.data ?? []).map((i) => ({
        id: i.id,
        handle: i.invitee_handle,
        email: i.invitee_email,
        role: i.role as CollabRole,
        token: i.token,
        status: i.status as InvitationStatus,
        expiresAt: i.expires_at,
        createdAt: i.created_at,
      })),
    };
  });

export const updateCollaboratorRoleFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) =>
    z
      .object({
        storyId: z.string().min(1).max(120),
        userId: z.string().uuid(),
        role: z.enum(["co_author", "editor", "viewer"]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertOwner(supabaseAdmin, data.storyId, context.userId);
    const { error } = await supabaseAdmin
      .from("story_collaborators")
      .update({ role: data.role })
      .eq("story_id", data.storyId)
      .eq("user_id", data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const removeCollaboratorFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) =>
    z.object({ storyId: z.string().min(1).max(120), userId: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertOwner(supabaseAdmin, data.storyId, context.userId);
    const { error } = await supabaseAdmin
      .from("story_collaborators")
      .delete()
      .eq("story_id", data.storyId)
      .eq("user_id", data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const revokeInvitationFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) => z.object({ invitationId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: inv, error } = await supabaseAdmin
      .from("story_invitations")
      .select("id, invited_by")
      .eq("id", data.invitationId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!inv) throw new Error("invitation not found");
    if (inv.invited_by !== context.userId) throw new Error("not your invitation");
    const { error: upErr } = await supabaseAdmin
      .from("story_invitations")
      .update({ status: "revoked" })
      .eq("id", data.invitationId);
    if (upErr) throw new Error(upErr.message);
    return { ok: true };
  });

export const getInvitationByTokenFn = createServerFn({ method: "GET" })
  .validator((input) => z.object({ token: z.string().min(8).max(64) }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: inv, error } = await supabaseAdmin
      .from("story_invitations")
      .select("id,story_id,role,status,expires_at,invitee_handle,invitee_email,invited_by")
      .eq("token", data.token)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!inv) return { found: false as const };

    const expired = new Date(inv.expires_at).getTime() < Date.now();
    const effectiveStatus = expired && inv.status === "pending" ? "expired" : inv.status;

    const [storyRes, inviterRes] = await Promise.all([
      supabaseAdmin
        .from("stories")
        .select("id,title,tagline,cover_url,gradient")
        .eq("id", inv.story_id)
        .maybeSingle(),
      supabaseAdmin.from("profiles").select("handle").eq("id", inv.invited_by).maybeSingle(),
    ]);

    return {
      found: true as const,
      invitationId: inv.id,
      role: inv.role as CollabRole,
      status: effectiveStatus as InvitationStatus,
      inviteeHandle: inv.invitee_handle,
      inviteeEmail: inv.invitee_email,
      inviterHandle: inviterRes.data?.handle ?? "@someone",
      story: storyRes.data
        ? {
            id: storyRes.data.id,
            title: storyRes.data.title,
            tagline: storyRes.data.tagline,
            coverUrl: storyRes.data.cover_url,
            gradient: storyRes.data.gradient,
          }
        : null,
    };
  });

export const acceptInvitationFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) => z.object({ token: z.string().min(8).max(64) }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { userId } = context;

    const { data: inv, error } = await supabaseAdmin
      .from("story_invitations")
      .select("id,story_id,role,status,expires_at,invited_by,invitee_user_id,invitee_handle,invitee_email")
      .eq("token", data.token)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!inv) throw new Error("invitation not found");
    if (inv.status !== "pending") throw new Error(`invitation ${inv.status}`);
    if (new Date(inv.expires_at).getTime() < Date.now()) {
      await supabaseAdmin.from("story_invitations").update({ status: "expired" }).eq("id", inv.id);
      throw new Error("invitation expired");
    }
    // Invites addressed to a person can only be accepted by that person; open links stay open.
    const { invitationBelongsTo } = await import("./security-guards");
    const { data: me } = await supabaseAdmin.from("profiles").select("handle").eq("id", userId).maybeSingle();
    const myEmail = (context.claims as { email?: unknown } | undefined)?.email;
    if (!invitationBelongsTo(inv, { userId, handle: me?.handle ?? null, email: typeof myEmail === "string" ? myEmail : null })) {
      throw new Error("this invitation was sent to someone else");
    }

    const { error: colErr } = await supabaseAdmin
      .from("story_collaborators")
      .insert({
        story_id: inv.story_id,
        user_id: userId,
        role: inv.role,
        invited_by: inv.invited_by,
      })
      .select()
      .single();
    if (colErr && !colErr.message.toLowerCase().includes("duplicate")) {
      throw new Error(colErr.message);
    }

    await supabaseAdmin
      .from("story_invitations")
      .update({ status: "accepted", accepted_at: new Date().toISOString(), invitee_user_id: userId })
      .eq("id", inv.id);

    // Notify inviter.
    const { data: accepterProfile } = await supabaseAdmin
      .from("profiles")
      .select("handle")
      .eq("id", userId)
      .maybeSingle();
    const { emitNotification } = await import("@/lib/notifications.server");
    await emitNotification({
      userId: inv.invited_by,
      kind: "collab_accepted",
      title: `${accepterProfile?.handle ?? "@someone"} accepted your co-author invite`,
      deeplink: `/s/${inv.story_id}`,
      storyId: inv.story_id,
      actor: accepterProfile?.handle ?? undefined,
      priority: "normal",
    });

    return { ok: true, storyId: inv.story_id };
  });
