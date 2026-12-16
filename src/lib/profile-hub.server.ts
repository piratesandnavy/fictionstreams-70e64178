import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { profilePublicClient } from "./profile-public.server";
import { canViewVisual, mediaPath, unlockSplit, type VisualKind } from "./visual-ladder";
import type { VisualDTO } from "./visuals.server";
import { loadVisualAccess } from "./visual-access.server";
import { readingProgress } from "./profile-shelf";

export type ProfileStory = {
  id: string;
  title: string;
  cover: string | null;
  tagline: string;
  status: string;
  archived: boolean;
  role: string;
  lastBranch: string | null;
  contributors: number;
  closesAt: string | null;
  canonDrops: number;
  readDrops: number;
};
export type NetworkPerson = { handle: string; hue: string; avatarUrl: string | null };

/** Privileged relationship reads expose only public identity, never raw follow rows. */
export async function publicProfileHub(handle: string) {
  const publicClient = profilePublicClient();
  const { data: profile, error } = await publicClient
    .from("profiles")
    .select("id,created_at")
    .eq("handle", handle)
    .maybeSingle();
  if (error) throw new Error("Couldn't load this profile");
  if (!profile) return null;
  const [followers, following, collaborations, visuals] = await Promise.all([
    supabaseAdmin.from("author_follows").select("follower_id").eq("author_id", profile.id),
    supabaseAdmin.from("author_follows").select("author_id").eq("follower_id", profile.id),
    supabaseAdmin
      .from("story_collaborators")
      .select("story_id,role")
      .eq("user_id", profile.id)
      .eq("role", "co_author"),
    supabaseAdmin
      .from("drop_visuals")
      .select(
        "id,branch_id,story_id,kind,style,framing,mood,panel_urls,is_founding,created_at,stories!inner(title,archived_at)",
      )
      .eq("producer_id", profile.id)
      .eq("status", "ready")
      .is("hidden_at", null)
      .is("stories.archived_at", null)
      .order("created_at", { ascending: false }),
  ]);
  if (followers.error || following.error || collaborations.error || visuals.error)
    throw new Error("Couldn't load the creative portfolio");
  const followerIds = (followers.data ?? []).map((row) => row.follower_id);
  const followingIds = (following.data ?? []).map((row) => row.author_id);
  const personIds = [...new Set([...followerIds, ...followingIds])];
  const { data: profiles, error: peopleError } = personIds.length
    ? await publicClient.from("profiles").select("id,handle,hue,avatar_url").in("id", personIds)
    : { data: [], error: null };
  if (peopleError) throw new Error("Couldn't load the follower network");
  const people = (ids: string[]): NetworkPerson[] =>
    ids.flatMap((id) => {
      const person = (profiles ?? []).find((p) => p.id === id);
      return person?.handle?.trim()
        ? [{ handle: person.handle, hue: person.hue, avatarUrl: person.avatar_url }]
        : [];
    });
  const ids = (collaborations.data ?? []).map((c) => c.story_id);
  const { data: coStories, error: coError } = ids.length
    ? await publicClient
        .from("stories")
        .select("id,title,cover_url,tagline,status,archived_at,contributors_count,closes_at")
        .in("id", ids)
    : { data: [], error: null };
  if (coError) throw new Error("Couldn't load co-authored stories");
  return {
    joinedAt: profile.created_at,
    followers: people(followerIds),
    following: people(followingIds),
    coStories: (coStories ?? []).map(
      (s): ProfileStory => ({
        id: s.id,
        title: s.title,
        cover: s.cover_url,
        tagline: s.tagline,
        status: s.status,
        archived: false,
        role: "co-author",
        lastBranch: null,
        contributors: s.contributors_count,
        closesAt: s.closes_at,
        canonDrops: 0,
        readDrops: 0,
      }),
    ),
    visuals: (visuals.data ?? []).map((v): VisualDTO & { storyId: string; storyTitle: string } => ({
      id: v.id,
      branchId: v.branch_id,
      storyId: v.story_id,
      storyTitle: v.stories.title,
      kind: v.kind as VisualKind,
      style: v.style,
      framing: v.framing,
      mood: v.mood,
      mediaUrl: null,
      panelUrls: [],
      panelCount: (v.panel_urls ?? []).length || 1,
      locked: true,
      unlockPrice: unlockSplit(v.kind as VisualKind).price,
      isMine: false,
      status: "ready",
      isFounding: v.is_founding,
      producer: handle,
      castBy: null,
      author: null,
      createdAt: v.created_at,
      votes: 0,
      votedByMe: false,
    })),
  };
}

/** Caller identity comes only from authenticated middleware; no target user parameter. */
export async function privateProfileHub(client: SupabaseClient<Database>, userId: string) {
  const [follows, bookmarks, ownStories, collaborators, ownedVisuals, spends] = await Promise.all([
    client.from("follows").select("story_id").eq("follower_id", userId),
    client
      .from("reader_bookmarks")
      .select("story_id,branch_id")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    client
      .from("stories")
      .select("id,title,cover_url,tagline,status,archived_at,contributors_count,closes_at")
      .eq("author_id", userId)
      .order("updated_at", { ascending: false }),
    client.from("story_collaborators").select("story_id,role").eq("user_id", userId),
    client.from("drop_visuals").select("id").eq("producer_id", userId),
    client
      .from("drop_visual_unlocks")
      .select("cost,created_at,visual_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  ]);
  if (
    follows.error ||
    bookmarks.error ||
    ownStories.error ||
    collaborators.error ||
    ownedVisuals.error ||
    spends.error
  )
    throw new Error("Couldn't load your profile details");
  const shelfIds = [
    ...new Set([
      ...(follows.data ?? []).map((r) => r.story_id),
      ...(bookmarks.data ?? []).map((r) => r.story_id),
    ]),
  ];
  const coIds = (collaborators.data ?? []).map((r) => r.story_id);
  const ids = [...new Set([...shelfIds, ...coIds, ...(ownStories.data ?? []).map((s) => s.id)])];
  const { data: stories, error } = ids.length
    ? await client
        .from("stories")
        .select("id,title,cover_url,tagline,status,archived_at,contributors_count,closes_at")
        .in("id", ids)
    : { data: [], error: null };
  if (error) throw new Error("Couldn't load your reading shelf");
  const { data: canonRows, error: canonError } = shelfIds.length
    ? await client
        .from("branches")
        .select("id,story_id,ord")
        .in("story_id", shelfIds)
        .eq("is_canon", true)
        .order("ord", { ascending: true })
    : { data: [], error: null };
  if (canonError) throw new Error("Couldn't load your reading progress");
  const canonByStory = new Map<string, string[]>();
  for (const branch of canonRows ?? []) {
    canonByStory.set(branch.story_id, [...(canonByStory.get(branch.story_id) ?? []), branch.id]);
  }
  const mapStory = (s: NonNullable<typeof stories>[number], role: string): ProfileStory => {
    const lastBranch = (bookmarks.data ?? []).find((b) => b.story_id === s.id)?.branch_id ?? null;
    const progress = readingProgress(canonByStory.get(s.id) ?? [], lastBranch);
    return {
      id: s.id,
      title: s.title,
      cover: s.cover_url,
      tagline: s.tagline,
      status: s.status,
      archived: !!s.archived_at,
      role,
      lastBranch,
      contributors: s.contributors_count,
      closesAt: s.closes_at,
      ...progress,
    };
  };
  const visualIds = (ownedVisuals.data ?? []).map((v) => v.id);
  // Aggregate the producer's receipts without disclosing readers or their wallets.
  const { data: receipts, error: receiptError } = visualIds.length
    ? await supabaseAdmin
        .from("drop_visual_unlocks")
        .select("producer_share,created_at,visual_id")
        .in("visual_id", visualIds)
        .order("created_at", { ascending: false })
    : { data: [], error: null };
  if (receiptError) throw new Error("Couldn't load your producer earnings");
  const { data: authorReceipts, error: authorError } = await supabaseAdmin
    .from("drop_visual_unlocks")
    .select("author_share,created_at,visual_id")
    .eq("author_id", userId)
    .gt("author_share", 0)
    .order("created_at", { ascending: false })
    .limit(200);
  if (authorError) throw new Error("Could not load your author royalties");
  const { data: castReceipts, error: castError } = await supabaseAdmin
    .from("drop_visual_unlocks")
    .select("cast_share,created_at,visual_id")
    .eq("cast_owner_id", userId)
    .gt("cast_share", 0)
    .order("created_at", { ascending: false })
    .limit(200);
  if (castError) throw new Error("Could not load your cast deck royalties");
  return {
    shelf: (stories ?? [])
      .filter((s) => shelfIds.includes(s.id))
      .map((s) => mapStory(s, "following")),
    stories: [
      ...(ownStories.data ?? []).map((s) => mapStory(s, "creator")),
      ...(stories ?? [])
        .filter((s) => coIds.includes(s.id) && !(ownStories.data ?? []).some((o) => o.id === s.id))
        .map((s) =>
          mapStory(
            s,
            (collaborators.data ?? []).find((c) => c.story_id === s.id)?.role.replace("_", " ") ??
              "collaborator",
          ),
        ),
    ],
    producerEarned:
      (receipts ?? []).reduce((sum, r) => sum + r.producer_share, 0) +
      (castReceipts ?? []).reduce((sum, r) => sum + r.cast_share, 0),
    unlockCount: (receipts ?? []).length,
    activity: [
      ...(castReceipts ?? []).map((r) => ({
        id: `cast:${r.visual_id}:${r.created_at}`,
        amount: r.cast_share,
        date: r.created_at,
        label: "Cast deck royalty",
      })),
      ...(authorReceipts ?? []).map((r) => ({
        id: `author:${r.visual_id}:${r.created_at}`,
        amount: r.author_share,
        date: r.created_at,
        label: "Drop author royalty",
      })),
      ...(receipts ?? []).map((r) => ({
        id: `earned:${r.visual_id}:${r.created_at}`,
        amount: r.producer_share,
        date: r.created_at,
        label: "Visual royalty",
      })),
      ...(spends.data ?? []).map((r) => ({
        id: `spent:${r.visual_id}`,
        amount: -r.cost,
        date: r.created_at,
        label: "Visual unlock",
      })),
    ]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 50),
  };
}

export async function profileVisualMedia(userId: string, visualIds: string[]) {
  if (!visualIds.length) return [];
  const [visuals, unlocks, access] = await Promise.all([
    supabaseAdmin
      .from("drop_visuals")
      .select("id,producer_id,media_url,panel_urls,stories!inner(archived_at)")
      .in("id", visualIds)
      .eq("status", "ready")
      .is("hidden_at", null)
      .is("stories.archived_at", null),
    supabaseAdmin
      .from("drop_visual_unlocks")
      .select("visual_id")
      .eq("user_id", userId)
      .in("visual_id", visualIds),
    loadVisualAccess(userId, visualIds),
  ]);
  if (visuals.error || unlocks.error) throw new Error("Couldn't load visual access");
  const unlocked = new Set((unlocks.data ?? []).map((u) => u.visual_id));
  return Promise.all(
    (visuals.data ?? [])
      .filter((v) =>
        canViewVisual(
          v.producer_id,
          userId,
          unlocked.has(v.id) || access.passes.has(v.id) || access.isPro,
        ),
      )
      .map(async (v) => {
        const subscriptionOnly =
          access.isPro &&
          !unlocked.has(v.id) &&
          !access.passes.has(v.id) &&
          v.producer_id !== userId;
        const seconds = subscriptionOnly
          ? Math.max(
              1,
              Math.min(60, Math.floor(((access.proUntil ?? Date.now()) - Date.now()) / 1000)),
            )
          : 3600;
        const { data, error } = v.media_url
          ? await supabaseAdmin.storage
              .from("drop-visuals")
              .createSignedUrl(mediaPath(v.media_url), seconds)
          : { data: null, error: null };
        if (error) throw new Error("Couldn't open this visual");
        const panelUrls: string[] = [];
        for (const url of v.panel_urls ?? []) {
          const { data: panel, error: panelError } = await supabaseAdmin.storage
            .from("drop-visuals")
            .createSignedUrl(mediaPath(url), seconds);
          if (panelError) throw new Error("Couldn't open this storyboard");
          if (panel?.signedUrl) panelUrls.push(panel.signedUrl);
        }
        return {
          id: v.id,
          mediaUrl: data?.signedUrl ?? null,
          panelUrls,
          isMine: v.producer_id === userId,
        };
      }),
  );
}
