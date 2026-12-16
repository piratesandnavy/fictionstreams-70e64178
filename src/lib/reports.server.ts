import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { mediaPath } from "./visual-ladder";
import type { ReportTarget } from "./moderation";

/** Role check runs as the signed-in user, so it can never be satisfied by a client claim. */
export async function isModerator(client: SupabaseClient<Database>, userId: string): Promise<boolean> {
  const [admin, moderator] = await Promise.all([
    client.rpc("has_role", { _user_id: userId, _role: "admin" }),
    client.rpc("has_role", { _user_id: userId, _role: "moderator" }),
  ]);
  return admin.data === true || moderator.data === true;
}

export type ReportGroup = {
  targetType: ReportTarget;
  targetId: string;
  storyId: string;
  storyTitle: string;
  text: string;
  author: string | null;
  media: { kind: "image" | "video"; url: string }[];
  hidden: boolean;
  count: number;
  reasons: string[];
  notes: string[];
  firstAt: string;
};

export async function listOpenReports(): Promise<ReportGroup[]> {
  const { data, error } = await supabaseAdmin
    .from("content_reports")
    .select("target_type,target_id,story_id,reason,note,snapshot,created_at,stories(title)")
    .eq("status", "open")
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .limit(500);
  if (error) throw new Error("Couldn't load reports");
  const groups = new Map<string, ReportGroup>();
  for (const r of data ?? []) {
    const key = `${r.target_type}:${r.target_id}`;
    const g = groups.get(key) ?? {
      targetType: r.target_type as ReportTarget, targetId: r.target_id, storyId: r.story_id, storyTitle: r.stories?.title ?? r.story_id,
      text: r.snapshot ?? "", author: null, media: [], hidden: false, count: 0, reasons: [], notes: [], firstAt: r.created_at,
    };
    g.count += 1;
    if (!g.reasons.includes(r.reason)) g.reasons.push(r.reason);
    if (r.note) g.notes.push(r.note);
    groups.set(key, g);
  }
  const ids = (type: ReportTarget) => [...groups.values()].filter((g) => g.targetType === type).map((g) => g.targetId);
  const [branches, visuals, messages] = await Promise.all([
    ids("branch").length ? supabaseAdmin.from("branches").select("id,text,profiles:author_id(handle)").in("id", ids("branch")) : null,
    ids("visual").length ? supabaseAdmin.from("drop_visuals").select("id,kind,media_url,panel_urls,hidden_at,profiles:producer_id(handle)").in("id", ids("visual")) : null,
    ids("lounge_message").length ? supabaseAdmin.from("lounge_messages").select("id,text,hidden_at,profiles!lounge_messages_author_id_fkey(handle)").in("id", ids("lounge_message")) : null,
  ]);
  for (const b of branches?.data ?? []) {
    const g = groups.get(`branch:${b.id}`);
    if (g) { g.text = b.text; g.author = b.profiles?.handle ?? null; }
  }
  for (const m of messages?.data ?? []) {
    const g = groups.get(`lounge_message:${m.id}`);
    if (g) { g.text = m.text; g.author = m.profiles?.handle ?? null; g.hidden = m.hidden_at !== null; }
  }
  for (const v of visuals?.data ?? []) {
    const g = groups.get(`visual:${v.id}`);
    if (!g) continue;
    g.author = v.profiles?.handle ?? null;
    g.hidden = v.hidden_at !== null;
    const paths = v.kind === "video" ? [v.media_url] : v.panel_urls?.length ? v.panel_urls : [v.media_url];
    for (const path of paths) {
      if (!path) continue;
      const { data: signed } = await supabaseAdmin.storage.from("drop-visuals").createSignedUrl(mediaPath(path), 600);
      if (signed?.signedUrl) g.media.push({ kind: v.kind === "video" ? "video" : "image", url: signed.signedUrl });
    }
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || a.firstAt.localeCompare(b.firstAt));
}
