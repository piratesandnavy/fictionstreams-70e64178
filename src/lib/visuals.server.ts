import {
  editImage,
  generateImage,
  generateVideo,
  getVideo,
  downloadVideo,
} from "@lovable.dev/ai-gateway";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { applyCharacterCards, producerRank } from "./producer-studio";
import { isArtStyle, resolveCharacterCardStyle, type ArtStyleId } from "./art-styles";
import { loadVisualAccess } from "./visual-access.server";
import {
  COOLDOWN_WINDOW_MS,
  cooldownState,
  buildStoryboardPrompts,
  buildVisualPrompt,
  selectVisualCast,
  unlockSplit,
  canViewVisual,
  mediaPath,
  orderCuts,
  productionCost,
  type VisualKind,
  type ProductionKind,
  type StoryboardPanelCount,
  type MusicMood,
  FRAMINGS,
  MOODS,
} from "./visual-ladder";

export type VisualDTO = {
  id: string;
  kind: VisualKind;
  style: string;
  framing: string;
  mood: string;
  mediaUrl: string | null;
  panelUrls: string[];
  panelCount: number;
  status: string;
  isFounding: boolean;
  producer: string | null;
  /** Owner of the cast deck, only when it is someone other than the producer. */
  castBy: string | null;
  author: string | null;
  votes: number;
  votedByMe: boolean;
  createdAt: string;
  branchId: string;
  locked: boolean;
  unlockPrice: number;
  isMine: boolean;
  producerRank?: ReturnType<typeof producerRank> | null;
  adAccess?: { remaining: number; readyAt: number | null; available: boolean } | null;
};

async function recentUnlocks(userId: string) {
  const since = new Date(Date.now() - COOLDOWN_WINDOW_MS).toISOString();
  const { data } = await supabaseAdmin
    .from("drop_visuals")
    .select("created_at")
    .eq("producer_id", userId)
    .gt("cost", 0)
    .neq("status", "failed")
    .gte("created_at", since);
  return (data ?? []).map((r) => new Date(r.created_at).getTime());
}

export async function getCooldown(userId: string) {
  const [recent, access] = await Promise.all([recentUnlocks(userId), loadVisualAccess(userId)]);
  return cooldownState(recent, Date.now(), access.isPro);
}

async function signed(url: string | null, seconds = 60 * 60) {
  if (!url) return null;
  const { data } = await supabaseAdmin.storage
    .from("drop-visuals")
    .createSignedUrl(mediaPath(url), seconds);
  return data?.signedUrl ?? null;
}

async function loadVisuals(
  filter: { branchId?: string; storyId?: string },
  userId: string | null,
): Promise<VisualDTO[]> {
  let q = supabaseAdmin
    .from("drop_visuals")
    .select(
      "id, branch_id, kind, style, framing, mood, media_url, panel_urls, status, is_founding, created_at, producer_id, profiles:producer_id(handle), cast_decks(owner_id, profiles:owner_id(handle)), branches!inner(profiles:author_id(handle)), drop_visual_votes(user_id), stories!inner(archived_at)",
    )
    .is("stories.archived_at", null)
    .is("hidden_at", null);
  if (filter.branchId) q = q.eq("branch_id", filter.branchId);
  if (filter.storyId) q = q.eq("story_id", filter.storyId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  const rows = (data ?? []).filter(
    (r) => r.status === "ready" || (userId && r.producer_id === userId && r.status === "rendering"),
  );
  const access = await loadVisualAccess(
    userId,
    rows.map((r) => r.id),
  );
  let unlocked = new Set<string>();
  if (userId && rows.length) {
    const { data: u } = await supabaseAdmin
      .from("drop_visual_unlocks")
      .select("visual_id")
      .eq("user_id", userId)
      .in(
        "visual_id",
        rows.map((r) => r.id),
      );
    unlocked = new Set((u ?? []).map((x) => x.visual_id));
  }
  // Return only earned public titles, never producer account IDs or balances.
  const ranks = new Map<string, ReturnType<typeof producerRank>>();
  for (const producerId of new Set(
    rows.filter((r) => r.profiles?.handle).map((r) => r.producer_id),
  )) {
    const { count, error: rankError } = await supabaseAdmin
      .from("drop_visuals")
      .select("id", { count: "exact", head: true })
      .eq("producer_id", producerId)
      .eq("kind", "video")
      .eq("status", "ready");
    if (!rankError && count !== null) ranks.set(producerId, producerRank(count));
  }
  const mapped = await Promise.all(
    rows.map(async (r) => {
      const votes = (r.drop_visual_votes ?? []) as { user_id: string }[];
      const prof = r.profiles as { handle: string | null } | null;
      const kind = r.kind as VisualKind;
      const permanent = unlocked.has(r.id) || access.passes.has(r.id);
      const view = canViewVisual(r.producer_id, userId, permanent || access.isPro);
      const subscriptionOnly = access.isPro && !permanent && r.producer_id !== userId;
      const seconds = subscriptionOnly
        ? Math.max(
            1,
            Math.min(60, Math.floor(((access.proUntil ?? Date.now()) - Date.now()) / 1000)),
          )
        : 3600;
      const panelUrls: string[] = [];
      if (view) {
        for (const url of r.panel_urls ?? []) {
          const signedUrl = await signed(url, seconds);
          if (signedUrl) panelUrls.push(signedUrl);
        }
      }
      return {
        id: r.id,
        branchId: r.branch_id,
        kind,
        style: r.style,
        framing: r.framing,
        mood: r.mood,
        mediaUrl: view ? await signed(r.media_url, seconds) : null,
        panelUrls,
        panelCount: (r.panel_urls ?? []).length || 1,
        status: r.status,
        isFounding: r.is_founding,
        producer: prof?.handle ?? null,
        castBy:
          r.cast_decks && r.cast_decks.owner_id !== r.producer_id
            ? (r.cast_decks.profiles?.handle ?? null)
            : null,
        author: r.branches?.profiles?.handle ?? null,
        votes: votes.length,
        votedByMe: !!userId && votes.some((v) => v.user_id === userId),
        createdAt: r.created_at,
        locked: !view,
        unlockPrice: unlockSplit(kind).price,
        isMine: !!userId && r.producer_id === userId,
        producerRank: ranks.get(r.producer_id) ?? null,
        adAccess: access.adAccess,
        is_founding: r.is_founding,
        created_at: r.created_at,
      };
    }),
  );
  return orderCuts(mapped).map(({ is_founding: _a, created_at: _b, ...rest }) => rest);
}

export const listVisuals = (branchId: string, userId: string | null) =>
  loadVisuals({ branchId }, userId);
export const listStoryVisuals = (storyId: string, userId: string | null) =>
  loadVisuals({ storyId }, userId);

export async function unlockVisual(userId: string, visualId: string) {
  const { data: v } = await supabaseAdmin
    .from("drop_visuals")
    .select("kind, producer_id, status")
    .eq("id", visualId)
    .maybeSingle();
  if (!v || v.status !== "ready") throw new Error("this visual isn't available");
  if (v.producer_id === userId) return { ok: true as const };
  const access = await loadVisualAccess(userId, [visualId]);
  if (access.isPro || access.passes.has(visualId)) return { ok: true as const };
  const split = unlockSplit(v.kind as VisualKind);
  const { error } = await supabaseAdmin.rpc("unlock_visual", {
    _user_id: userId,
    _visual_id: visualId,
    _cost: split.price,
    _producer_share: split.producer,
  });
  if (error) {
    if (error.message.includes("not enough coins"))
      return { ok: false as const, reason: "coins" as const };
    throw new Error("couldn't unlock this visual");
  }
  return { ok: true as const };
}

export async function voteVisual(userId: string, visualId: string, vote: boolean) {
  const q = supabaseAdmin.from("drop_visual_votes");
  if (!vote) {
    await q.delete().eq("visual_id", visualId).eq("user_id", userId);
    return;
  }
  const { data: v } = await supabaseAdmin
    .from("drop_visuals")
    .select("status")
    .eq("id", visualId)
    .maybeSingle();
  if (v?.status !== "ready") throw new Error("couldn't save your vote");
  const { error } = await q.insert({ visual_id: visualId, user_id: userId });
  if (error && error.code !== "23505") throw new Error("couldn't save your vote");
}

async function upload(path: string, bytes: Uint8Array | Blob, contentType: string) {
  const { error } = await supabaseAdmin.storage
    .from("drop-visuals")
    .upload(path, bytes, { contentType, upsert: false });
  if (error) throw new Error("couldn't save the visual");
  return supabaseAdmin.storage.from("drop-visuals").getPublicUrl(path).data.publicUrl;
}

async function drawPanel(prompt: string, images: Blob[]) {
  const res = images.length
    ? await editImage({
        model: "openai/gpt-image-2.5-sunburst",
        image: images,
        prompt: `${prompt} Use the reference portraits to preserve identities, not their background or pose.`,
        size: "1024x1536",
        n: 1,
      })
    : await generateImage({
        model: "openai/gpt-image-2.5-sunburst",
        prompt,
        size: "1024x1536",
        n: 1,
      });
  const b64 = res.data?.[0]?.b64_json;
  if (!b64) throw new Error("the panel couldn't be drawn, no coins were taken");
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

async function uploadStoryboard(panels: Uint8Array[]) {
  const paths: string[] = [];
  try {
    for (const bytes of panels) {
      const path = `panels/${crypto.randomUUID()}.png`;
      paths.push(path);
      await upload(path, bytes, "image/png");
    }
  } catch (error) {
    await supabaseAdmin.storage.from("drop-visuals").remove(paths);
    throw error;
  }
  return paths.map(
    (path) => supabaseAdmin.storage.from("drop-visuals").getPublicUrl(path).data.publicUrl,
  );
}

async function hasFounding(branchId: string, kind: VisualKind) {
  const { count } = await supabaseAdmin
    .from("drop_visuals")
    .select("id", { count: "exact", head: true })
    .eq("branch_id", branchId)
    .eq("kind", kind)
    .eq("is_founding", true);
  return (count ?? 0) > 0;
}

export async function createVisual(
  userId: string,
  input: {
    branchId: string;
    kind: ProductionKind;
    panelCount: StoryboardPanelCount;
    panelDirections: string[];
    style: ArtStyleId;
    deckId?: string | undefined;
    scene: string;
    characters?: string[] | undefined;
    music?: MusicMood;
    voice?: boolean;
  },
) {
  const { data: branch } = await supabaseAdmin
    .from("branches")
    .select(
      "id, text, story_id, is_canon, stories!inner(title, archived_at, story_cast, cover_style)",
    )
    .eq("id", input.branchId)
    .maybeSingle();
  const story = branch?.stories as
    | { title: string; archived_at: string | null; story_cast: unknown; cover_style: string | null }
    | undefined;
  if (!branch || !branch.is_canon || !story || story.archived_at)
    throw new Error("visuals can only be made for canon drops");

  const cd = await getCooldown(userId);
  if (cd.locked) return { ok: false as const, reason: "cooldown" as const, readyAt: cd.readyAt };
  const storedKind: VisualKind = input.kind === "storyboard" ? "panel" : input.kind;
  const cost = productionCost(input.kind, input.panelCount);
  const { data: w } = await supabaseAdmin
    .from("wallet_balances")
    .select("available")
    .eq("user_id", userId)
    .maybeSingle();
  if (Number(w?.available ?? 0) < cost)
    return { ok: false as const, reason: "coins" as const, readyAt: null };

  // The chosen cast deck supplies both the locked style and the portraits; no deck means the cover style.
  const { data: deck, error: deckError } = input.deckId
    ? await supabaseAdmin
        .from("cast_decks")
        .select("id, style")
        .eq("id", input.deckId)
        .eq("story_id", branch.story_id)
        .maybeSingle()
    : { data: null, error: null };
  if (deckError || (input.deckId && !deck)) throw new Error("That cast deck isn't available");
  const { data: cards, error: cardsError } = deck
    ? await supabaseAdmin
        .from("character_cards")
        .select("character_name,anchor,style,media_path,status")
        .eq("deck_id", deck.id)
        .order("created_at")
        .limit(6)
    : { data: [], error: null };
  if (cardsError) throw new Error("Could not load character references");
  const selected = selectVisualCast(story.story_cast, input.characters);
  const references = (cards ?? []).filter(
    (c) => c.status === "ready" && selected.some((m) => m.name === c.character_name),
  );
  const style = resolveCharacterCardStyle({
    coverStyle: story.cover_style,
    chosenStyle: input.style,
    existingStyles: deck ? [{ status: "ready", style: deck.style }] : [],
    isPro: false,
  });
  const { assertArtStyleAccess } = await import("./art-style-access.server");
  if (isArtStyle(style)) await assertArtStyleAccess(userId, style);
  const prompt = buildVisualPrompt({
    kind: storedKind,
    storyTitle: story.title,
    dropText: branch.text,
    style,
    scene: input.scene,
    cast: applyCharacterCards(selected, cards ?? []),
    music: input.music,
    voice: input.voice,
  });
  const founding = !(await hasFounding(branch.id, storedKind));
  const base = {
    story_id: branch.story_id,
    branch_id: branch.id,
    producer_id: userId,
    deck_id: deck?.id ?? null,
    kind: storedKind,
    style,
    framing: FRAMINGS[0],
    mood: MOODS[0],
    cost,
  };

  const images: Blob[] = [];
  for (const reference of references) {
    if (!reference.media_path) continue;
    const { data: image, error } = await supabaseAdmin.storage
      .from("drop-visuals")
      .download(reference.media_path);
    if (error || !image) throw new Error("Could not load the locked character portrait");
    images.push(image);
  }
  if (input.kind === "storyboard") {
    const prompts = buildStoryboardPrompts({
      storyTitle: story.title,
      dropText: branch.text,
      style,
      scene: input.scene,
      cast: applyCharacterCards(selected, cards ?? []),
      panelCount: input.panelCount,
      panelDirections: input.panelDirections,
    });
    // At most three concurrent image requests; no charge until every panel succeeds.
    const panels = await Promise.all(prompts.map((panelPrompt) => drawPanel(panelPrompt, images)));
    const urls = await uploadStoryboard(panels);
    const { error: chargeError } = await supabaseAdmin.rpc("spend_visual_coins", {
      _user_id: userId,
      _cost: cost,
    });
    if (chargeError) {
      await supabaseAdmin.storage.from("drop-visuals").remove(urls.map(mediaPath));
      throw new Error("Could not charge stars for this storyboard");
    }
    const visual = { ...base, media_url: urls[0]!, panel_urls: urls, status: "ready" };
    let { error } = await supabaseAdmin
      .from("drop_visuals")
      .insert({ ...visual, is_founding: founding });
    if (error && founding)
      ({ error } = await supabaseAdmin
        .from("drop_visuals")
        .insert({ ...visual, is_founding: false }));
    if (error) {
      await supabaseAdmin.rpc("refund_visual_coins", { _user_id: userId, _cost: cost });
      await supabaseAdmin.storage.from("drop-visuals").remove(urls.map(mediaPath));
      throw new Error(error.message);
    }
    return { ok: true as const, reason: null, readyAt: null };
  }

  if (input.kind === "panel") {
    const bytes = await drawPanel(prompt, images);
    const url = await upload(`panels/${crypto.randomUUID()}.png`, bytes, "image/png");
    const { error: chargeError } = await supabaseAdmin.rpc("spend_visual_coins", {
      _user_id: userId,
      _cost: cost,
    });
    if (chargeError) throw new Error("Could not charge stars for this panel");
    let { error } = await supabaseAdmin
      .from("drop_visuals")
      .insert({ ...base, media_url: url, status: "ready", is_founding: founding });
    if (error && founding)
      ({ error } = await supabaseAdmin
        .from("drop_visuals")
        .insert({ ...base, media_url: url, status: "ready", is_founding: false }));
    if (error) throw new Error(error.message);
    return { ok: true as const, reason: null, readyAt: null };
  }

  const videoReferences = await Promise.all(
    images.map(async (image) => {
      const bytes = new Uint8Array(await image.arrayBuffer());
      let binary = "";
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return { type: "image" as const, data: btoa(binary), mime_type: image.type || "image/png" };
    }),
  );
  const job = await generateVideo({
    model: "google/gemini-omni-1.1-flash",
    input: videoReferences.length
      ? [
          {
            type: "text",
            text: `${prompt} Preserve the identities in these locked character portraits.`,
          },
          ...videoReferences,
        ]
      : prompt,
    response_format: { type: "video", duration: "6s", resolution: "720p", aspect_ratio: "9:16" },
  });
  await supabaseAdmin.rpc("spend_visual_coins", { _user_id: userId, _cost: cost });
  const { error } = await supabaseAdmin
    .from("drop_visuals")
    .insert({ ...base, job_id: job.id, status: "rendering", is_founding: false });
  if (error) throw new Error(error.message);
  return { ok: true as const, reason: null, readyAt: null };
}

/** Checks one rendering video owned by the user; saves it when finished, refunds when failed. */
export async function refreshVideo(userId: string, visualId: string) {
  const { data: v } = await supabaseAdmin
    .from("drop_visuals")
    .select("*")
    .eq("id", visualId)
    .eq("producer_id", userId)
    .maybeSingle();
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
  const { error } = await supabaseAdmin
    .from("drop_visuals")
    .update({ status: "ready", media_url: url, is_founding: founding })
    .eq("id", v.id);
  if (error && founding)
    await supabaseAdmin
      .from("drop_visuals")
      .update({ status: "ready", media_url: url })
      .eq("id", v.id);
  return { status: "ready" };
}
