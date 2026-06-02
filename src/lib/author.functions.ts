import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type AuthorProfile = {
  id: string;
  handle: string;
  hue: string;
  bio: string | null;
  accepted: number;
  proposalsCount: number;
  winRate: number;
  earnedDisplay: string;
  recent: { id: string; text: string; storyId: string }[];
  stories: { id: string; title: string; status: string; contributors: number }[];
};

export const getAuthorProfileFn = createServerFn({ method: "GET" })
  .inputValidator((input) =>
    z.object({ handle: z.string().min(1).max(40) }).parse(input),
  )
  .handler(async ({ data }): Promise<AuthorProfile | null> => {
    const handle = data.handle.startsWith("@")
      ? data.handle.toLowerCase()
      : `@${data.handle.toLowerCase()}`;

    const { data: prof, error } = await supabaseAdmin
      .from("profiles")
      .select("id,handle,hue,bio")
      .eq("handle", handle)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!prof) return null;

    const [branchesRes, storiesRes] = await Promise.all([
      supabaseAdmin
        .from("branches")
        .select("id,text,story_id,is_canon,is_proposal,created_at")
        .eq("author_id", prof.id)
        .order("created_at", { ascending: false })
        .limit(200),
      supabaseAdmin
        .from("stories")
        .select("id,title,status,contributors_count")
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
    const recent = branches
      .filter((b) => b.is_canon)
      .slice(0, 6)
      .map((b) => ({ id: b.id, text: b.text, storyId: b.story_id }));

    return {
      id: prof.id,
      handle: prof.handle ?? handle,
      hue: prof.hue,
      bio: prof.bio,
      accepted,
      proposalsCount,
      winRate,
      earnedDisplay: "—",
      recent,
      stories: (storiesRes.data ?? []).map((s) => ({
        id: s.id,
        title: s.title,
        status: s.status,
        contributors: s.contributors_count,
      })),
    };
  });
