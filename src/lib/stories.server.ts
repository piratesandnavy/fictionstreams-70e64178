import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Branch, Proposal, Season } from "@/lib/mock-story";
import type { Story, StoryTag } from "@/lib/mock-stories";
import { normalizeCast } from "./cast";
import { assembleParticipants } from "./story-participants";

type StoryRow = {
  id: string;
  title: string;
  tagline: string;
  synopsis: string | null;
  author_id: string;
  gradient: string;
  cover_url: string | null;
  status: Story["status"];
  tags: string[];
  seasons_count: number;
  closes_at: string | null;
  contributors_count: number;
  readers_count: number;
  stakes_display: string;
  archived_at: string | null;
  story_cast?: unknown;
};

type BranchRow = {
  id: string;
  story_id: string;
  season_id: string | null;
  parent_branch_id: string | null;
  text: string;
  author_id: string;
  weight: "high" | "mid" | "low";
  beat: string | null;
  is_canon: boolean;
  is_proposal: boolean;
  vote_pct: number;
  trending: boolean;
  ord: number;
};

type SeasonRow = {
  id: string;
  story_id: string;
  number: string;
  title: string;
  status: "live" | "ended" | "upcoming";
  ord: number;
};

type ProfileRow = { id: string; handle: string | null };

function authorHandle(map: Map<string, string>, id: string): string {
  return map.get(id) ?? "@anon";
}

function toBranch(row: BranchRow, authors: Map<string, string>): Branch {
  return {
    id: row.id,
    text: row.text,
    author: authorHandle(authors, row.author_id),
    stakes: "0",
    weight: row.weight,
    beat: row.beat ?? undefined,
  };
}

function toProposal(row: BranchRow, authors: Map<string, string>): Proposal {
  return {
    id: row.id,
    text: row.text,
    author: authorHandle(authors, row.author_id),
    beat: row.beat ?? "#beat",
    votePct: row.vote_pct,
    trending: row.trending || undefined,
  };
}

function toSeason(row: SeasonRow): Season {
  return {
    id: row.id,
    number: row.number,
    title: row.title,
    status: row.status,
    contributors: 0,
    branches: 0,
    stakes: "—",
  };
}

function assembleStory(
  row: StoryRow,
  branches: BranchRow[],
  seasons: SeasonRow[],
  authors: Map<string, string>,
): Story {
  const storyBranches = branches.filter((b) => b.story_id === row.id);
  const canon = storyBranches
    .filter((b) => b.is_canon)
    .sort((a, b) => a.ord - b.ord)
    .map((b) => toBranch(b, authors));
  const proposals = storyBranches
    .filter((b) => b.is_proposal)
    .sort((a, b) => a.ord - b.ord)
    .map((b) => toProposal(b, authors));
  const storySeasons = seasons
    .filter((s) => s.story_id === row.id)
    .sort((a, b) => a.ord - b.ord)
    .map(toSeason);
  const currentBeat = canon[canon.length - 1]?.text ?? "";
  return {
    id: row.id,
    title: row.title,
    tagline: row.tagline,
    synopsis: row.synopsis ?? undefined,
    author: authorHandle(authors, row.author_id),
    authorId: row.author_id,
    gradient: row.gradient,
    cover: row.cover_url ?? "",
    currentBeat,
    status: row.status,
    contributors: row.contributors_count,
    readersCount: row.readers_count,
    stakes: row.stakes_display,
    seasonsCount: row.seasons_count,
    closesAt: row.closes_at ?? undefined,
    tags: row.tags as StoryTag[],
    archived: !!row.archived_at,
    cast: normalizeCast(row.story_cast),
    canonical: canon,
    proposals,
    seasons: storySeasons,
  };
}

export async function fetchAllStories(): Promise<Story[]> {
  const [storiesRes, branchesRes, seasonsRes, profilesRes] = await Promise.all([
    supabaseAdmin
      .from("stories")
      .select("*")
      .is("archived_at", null)
      .order("created_at", { ascending: false }),
    supabaseAdmin.from("branches").select("*"),
    supabaseAdmin.from("seasons").select("*"),
    supabaseAdmin.from("profiles").select("id, handle"),
  ]);
  if (storiesRes.error) throw new Error(storiesRes.error.message);
  if (branchesRes.error) throw new Error(branchesRes.error.message);
  if (seasonsRes.error) throw new Error(seasonsRes.error.message);
  if (profilesRes.error) throw new Error(profilesRes.error.message);

  const authors = new Map<string, string>(
    (profilesRes.data as ProfileRow[]).map((p) => [p.id, p.handle ?? "@anon"]),
  );
  return (storiesRes.data as StoryRow[]).map((row) =>
    assembleStory(row, branchesRes.data as BranchRow[], seasonsRes.data as SeasonRow[], authors),
  );
}

/** Archived stories are returned only to their author; everyone else gets null. */
export async function fetchStoryById(id: string, viewerId: string | null = null): Promise<Story | null> {
  const [storyRes, branchesRes, seasonsRes, profilesRes, votersRes] = await Promise.all([
    supabaseAdmin.from("stories").select("*").eq("id", id).maybeSingle(),
    supabaseAdmin.from("branches").select("*").eq("story_id", id),
    supabaseAdmin.from("seasons").select("*").eq("story_id", id),
    supabaseAdmin.from("profiles").select("id, handle, hue"),
    // This privileged projection is necessary because vote rows are private.
    // Only public participant profiles are returned, never votes or user IDs.
    supabaseAdmin.from("story_votes").select("user_id").eq("story_id", id),
  ]);
  if (storyRes.error) throw new Error(storyRes.error.message);
  if (!storyRes.data) return null;
  if (storyRes.data.archived_at && storyRes.data.author_id !== viewerId) return null;
  if (branchesRes.error) throw new Error(branchesRes.error.message);
  if (seasonsRes.error) throw new Error(seasonsRes.error.message);
  if (profilesRes.error) throw new Error(profilesRes.error.message);
  if (votersRes.error) throw new Error(votersRes.error.message);

  const authors = new Map<string, string>(
    (profilesRes.data as ProfileRow[]).map((p) => [p.id, p.handle ?? "@anon"]),
  );
  const story = assembleStory(
    storyRes.data as StoryRow,
    branchesRes.data as BranchRow[],
    seasonsRes.data as SeasonRow[],
    authors,
  );
  story.participants = assembleParticipants(
    storyRes.data.author_id,
    branchesRes.data ?? [],
    (votersRes.data ?? []).map((v) => v.user_id),
    profilesRes.data ?? [],
  );
  return story;
}
