import { generateImage, generateVideo, getVideo, downloadVideo } from "@lovable.dev/ai-gateway";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { normalizeCast } from "./cast";
import { VISUAL_COST, COOLDOWN_WINDOW_MS, cooldownState, buildVisualPrompt, orderCuts, type VisualKind, type VisualStyle, type VisualFraming, type VisualMood } from "./visual-ladder";

export type VisualDTO = {
  id: string; kind: VisualKind; style: string; framing: string; mood: string;
  mediaUrl: string | null; status: string; isFounding: boolean; producer: string | null;
  votes: number; votedByMe: boolean; createdAt: string;
};

const IS_PRO = false; // Pro subscription not yet available

async function recentUnlocks(userId: string) {
  const since = new Date(Date.now() - COOLDOWN_WINDOW_MS).toISOString();
  const { data } = await supabaseAdmin.from("drop_visuals").select("created_at")
    .eq("producer_id", userId).gt("cost", 0).neq("status", "failed").gte("created_at", since);
  return (data ?? []).map((r) => new Date(r.created_at).getTime());
}

export async function getCooldown(userId: string) {
  return cooldownState(await recentUnlocks(userId), Date.now(), IS_PRO);
}

export async function listVisuals(branchId: string, userId: string | null): Promise<VisualDTO[]> {
  const { data, error } = await supabaseAdmin.from("drop_visuals")
    .select("id, kind, style, framing, mood, media_url, status, is_founding, created_at, producer_id, profiles:producer_id(handle), drop_visual_votes(user_id), stories!inner(archived_at)")
    .eq("branch_id", branchId).is("stories.archived_at", null);
  if (error) throw new Error(error.message);
  const rows = (data ?? []).filter((r) => r.status === "ready" || (userId && r.producer_id === userId && r.status === "rendering"));
  const mapped = rows.map((r) => {
    const votes = (r.drop_visual_votes ?? []) as { user_id: string }[];
    const prof = r.profiles as { handle: string | null } | null;
    return {
      id: r.id, kind: r.kind as VisualKind, style: r.style, framing: r.framing, mood: r.mood,
      mediaUrl: r.media_url, status: r.status, isFounding: r.is_founding, producer: prof?.handle ?? null,
      votes: votes.length, votedByMe: !!userId && votes.some((v) => v.user_id === userId), createdAt: r.created_at,
      is_founding: r.is_founding, created_at: r.created_at,
    };
  });
  return orderCuts(mapped).map(({ is_founding: _a, created_at: _b, ...rest }) => rest);
}

async function upload(path: string, bytes: Uint8Array | Blob, contentType: string) {
  const { error } = await supabaseAdmin.storage.from("drop-visuals").upload(path, bytes, { contentType, upsert: false });
  if (error) throw new Error("couldn't save the visual");
  return supabaseAdmin.storage.from("drop-visuals").getPublicUrl(path).data.publicUrl;
}

async function hasFounding(branchId: string, kind: VisualKind) {
  const { count } = await supabaseAdmin.from("drop_visuals").select("id", { count: "exact", head: true })
    .eq("branch_id", branchId).eq("kind", kind).eq("is_founding", true);
  return (count ?? 0) > 0;
}

export async function createVisual(userId: string, input: { branchId: string; kind: VisualKind; style: VisualStyle; framing: VisualFraming; mood: VisualMood }) {
  const { data: branch } = await supabaseAdmin.from("branches").select("id, text, story_id, is_canon, stories!inner(title, archived_at, story_cast)")
    .eq("id", input.branchId).maybeSingle();
  const story = branch?.stories as { title: string; archived_at: string | null; story_cast: unknown } | undefined;
  if (!branch || !branch.is_canon || !story || story.archived_at) throw new Error("visuals can only be made for canon drops");

  const cd = await getCooldown(userId);
  if (cd.locked) return { ok: false as const, reason: "cooldown" as const, readyAt: cd.readyAt };
  const cost = VISUAL_COST[input.kind];
  const { data: w } = await supabaseAdmin.from("wallet_balances").select("available").eq("user_id", userId).maybeSingle();
  if (Number(w?.available ?? 0) < cost) return { ok: false as const, reason: "coins" as const, readyAt: null };

  const prompt = buildVisualPrompt({ kind: input.kind, storyTitle: story.title, dropText: branch.text, style: input.style, framing: input.framing, mood: input.mood, cast: normalizeCast(story.story_cast) });
  const founding = !(await hasFounding(branch.id, input.kind));
  const base = { story_id: branch.story_id, branch_id: branch.id, producer_id: userId, kind: input.kind, style: input.style, framing: input.framing, mood: input.mood, cost };

  if (input.kind === "panel") {
    const res = await generateImage({ model: "openai/gpt-image-2.5-sunburst", prompt, size: "1024x1536", n: 1 });
    const b64 = res.data?.[0]?.b64_json;
    if (!b64) throw new Error("the panel couldn't be drawn, no coins were taken");
    const url = await upload(`panels/${crypto.randomUUID()}.png`, Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), "image/png");
    await supabaseAdmin.rpc("spend_visual_coins", { _user_id: userId, _cost: cost });
    let { error } = await supabaseAdmin.from("drop_visuals").insert({ ...base, media_url: url, status: "ready", is_founding: founding });
    if (error && founding) ({ error } = await supabaseAdmin.from("drop_visuals").insert({ ...base, media_url: url, status: "ready", is_founding: false }));
    if (error) throw new Error(error.message);
    return { ok: true as const, reason: null, readyAt: null };
  }

  const job = await generateVideo({
    model: "google/gemini-omni-1.1-flash",
    input: prompt,
    response_format: { type: "video", duration: "6s", resolution: "720p", aspect_ratio: "9:16" },
  });
  await supabaseAdmin.rpc("spend_visual_coins", { _user_id: userId, _cost: cost });
  const { error } = await supabaseAdmin.from("drop_visuals").insert({ ...base, job_id: job.id, status: "rendering", is_founding: false });
  if (error) throw new Error(error.message);
  return { ok: true as const, reason: null, readyAt: null };
}

/** Checks one rendering video owned by the user; saves it when finished, refunds when failed. */
export async function refreshVideo(userId: string, visualId: string) {
  const { data: v } = await supabaseAdmin.from("drop_visuals").select("*").eq("id", visualId).eq("producer_id", userId).maybeSingle();
  if (!v || v.status !== "rendering" || !v.job_id) return { status: v?.status ?? "missing" };
  const job = (await getVideo(v.job_id)) as { status?: string };
  if (job.status === "failed") {
    await supabaseAdmin.from("drop_visuals").update({ status: "failed" }).eq("id", v.id);
    await supabaseAdmin.rpc("refund_visual_coins", { _user_id: userId, _cost: v.cost });
    return { status: "failed" };
  }
  if (job.status !== "completed") return { status: "rendering" };
  const blob = await (await downloadVideo(v.job_id)).blob();
  const url = await upload(`videos/${v.id}.mp4`, blob, "video/mp4");
  const founding = !(await hasFounding(v.branch_id, "video"));
  let { error } = await supabaseAdmin.from("drop_visuals").update({ status: "ready", media_url: url, is_founding: founding }).eq("id", v.id);
  if (error && founding) await supabaseAdmin.from("drop_visuals").update({ status: "ready", media_url: url }).eq("id", v.id);
  return { status: "ready" };
}
