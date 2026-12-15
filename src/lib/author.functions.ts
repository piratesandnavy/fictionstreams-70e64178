import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type AuthorProfile = {
  id: string;
  handle: string;
  hue: string;
  bio: string | null;
  avatarUrl: string | null;
  accepted: number;
  proposalsCount: number;
  winRate: number;
  earnedDisplay: string;
  recent: { id: string; text: string; storyId: string }[];
  stories: {
    id: string;
    title: string;
    status: string;
    contributors: number;
    archived: boolean;
    cover: string | null;
    tagline: string | null;
    closesAt: string | null;
  }[];
  canonizedWords: number;
  biggestWonStake: number;
  lifetimeWon: number;
  activeStakeCount: number;
  activeStakeStoryCount: number;
};

function wordCount(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

export const getAuthorProfileFn = createServerFn({ method: "GET" })
  .validator((input) => z.object({ handle: z.string().min(1).max(40) }).parse(input))
  .handler(async ({ data }): Promise<AuthorProfile | null> => {
    const { profilePublicClient } = await import("./profile-public.server");
    const supabase = profilePublicClient();
    const handle = data.handle.startsWith("@")
      ? data.handle.toLowerCase()
      : `@${data.handle.toLowerCase()}`;

    const { data: prof, error } = await supabase
      .from("profiles")
      .select("id,handle,hue,bio,avatar_url")
      .eq("handle", handle)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!prof) return null;

    const [branchesRes, storiesRes] = await Promise.all([
      supabase
        .from("branches")
        .select("id,text,story_id,is_canon,is_proposal,created_at,stories!inner(archived_at)")
        .is("stories.archived_at", null)
        .eq("author_id", prof.id)
        .order("created_at", { ascending: false })
        .limit(200),
      supabase
        .from("stories")
        .select("id,title,status,contributors_count,archived_at,cover_url,tagline,closes_at")
        .eq("author_id", prof.id)
        .order("updated_at", { ascending: false }),
    ]);
    if (branchesRes.error) throw new Error(branchesRes.error.message);
    if (storiesRes.error) throw new Error(storiesRes.error.message);

    const branches = branchesRes.data ?? [];
    const accepted = branches.filter((b) => b.is_canon).length;
    const proposalsCount = branches.filter((b) => b.is_proposal).length;
    const total = accepted + proposalsCount;
    const winRate = total === 0 ? 0 : Math.round((accepted / total) * 100);
    const canonized = branches.filter((b) => b.is_canon);
    const canonizedWords = canonized.reduce((sum, b) => sum + wordCount(b.text), 0);
    const recent = canonized.map((b) => ({ id: b.id, text: b.text, storyId: b.story_id }));

    // Financial state is owner-only, fetched through authenticated wallet calls.
    const biggestWonStake = 0;
    const lifetimeWon = 0;
    const activeStakeCount = 0;
    const activeStakeStoryCount = 0;

    return {
      id: prof.id,
      handle: prof.handle ?? handle,
      hue: prof.hue,
      bio: prof.bio,
      avatarUrl: prof.avatar_url,
      accepted,
      proposalsCount,
      winRate,
      earnedDisplay: lifetimeWon > 0 ? `+${lifetimeWon}` : "—",
      recent,
      stories: (storiesRes.data ?? []).map((s) => ({
        id: s.id,
        title: s.title,
        status: s.status,
        contributors: s.contributors_count,
        archived: !!s.archived_at,
        cover: s.cover_url ?? null,
        tagline: s.tagline ?? null,
        closesAt: s.closes_at,
      })),
      canonizedWords,
      biggestWonStake,
      lifetimeWon,
      activeStakeCount,
      activeStakeStoryCount,
    };
  });

export const getAuthorRankFn = createServerFn({ method: "GET" })
  .validator((input) => z.object({ handle: z.string().min(1).max(40) }).parse(input))
  .handler(async ({ data }): Promise<{ rank: number; total: number; words: number }> => {
    const { profilePublicClient } = await import("./profile-public.server");
    const supabase = profilePublicClient();
    const handle = data.handle.startsWith("@")
      ? data.handle.toLowerCase()
      : `@${data.handle.toLowerCase()}`;
    const { data: prof } = await supabase
      .from("profiles")
      .select("id")
      .eq("handle", handle)
      .maybeSingle();
    if (!prof) return { rank: 0, total: 0, words: 0 };
    const { data: rows } = await supabase
      .from("branches")
      .select("author_id,text,stories!inner(archived_at)")
      .eq("is_canon", true)
      .is("stories.archived_at", null);
    const totals = new Map<string, number>();
    for (const r of rows ?? []) {
      totals.set(r.author_id, (totals.get(r.author_id) ?? 0) + wordCount(r.text));
    }
    const sorted = Array.from(totals.entries()).sort((a, b) => b[1] - a[1]);
    const idx = sorted.findIndex(([id]) => id === prof.id);
    return {
      rank: idx >= 0 ? idx + 1 : 0,
      total: sorted.length,
      words: totals.get(prof.id) ?? 0,
    };
  });
