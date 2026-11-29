import { canonical as neonCanonical, proposals as neonProposals, seasons as neonSeasons, contributors as neonContributors, story as neonStory, round as neonRound, type Branch, type Proposal, type Season, type Contributor } from "./mock-story";
import { extraStoryData } from "./mock-stories-data";
import type { StoryParticipant } from "./story-participants";
import neonCover from "@/assets/covers/neon-drift.jpg.asset.json";
import saltwaterCover from "@/assets/covers/saltwater.jpg.asset.json";
import longQuietCover from "@/assets/covers/long-quiet.jpg.asset.json";
import lowOrbitCover from "@/assets/covers/low-orbit.jpg.asset.json";
import beforeStaticCover from "@/assets/covers/before-static.jpg.asset.json";

const inHours = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();

export type StoryTag =
  | "noir"
  | "mystery"
  | "thriller"
  | "horror"
  | "sci-fi"
  | "fantasy"
  | "romance"
  | "comedy"
  | "drama"
  | "literary"
  | "historical"
  | "adventure"
  | "young-adult"
  | "memoir"
  | "poetry";

export type Story = {
  id: string;
  title: string;
  tagline: string;
  synopsis?: string;
  author: string;
  authorId?: string;
  gradient: string;
  cover: string;
  currentBeat: string;
  status: "live" | "ended" | "upcoming" | "ending-soon" | "new";
  contributors: number;
  readersCount?: number;
  stakes: string;
  seasonsCount: number;
  closesAt?: string;
  tags: StoryTag[];
  archived?: boolean;
  canonical?: Branch[];
  proposals?: Proposal[];
  seasons?: Season[];
  contributorsList?: Contributor[];
  participants?: StoryParticipant[];
  cast?: { name: string; anchor: string }[];
};

export const stories: Story[] = [
  {
    id: "the-neon-drift",
    title: neonStory.title,
    tagline: neonStory.tagline,
    synopsis: neonStory.synopsis,
    author: neonStory.author,
    gradient: "from-accent/30 via-rose-200/40 to-violet-300/40",
    cover: neonCover.url,
    currentBeat: neonCanonical[neonCanonical.length - 1].text,
    status: "live",
    contributors: neonStory.totalContributors,
    stakes: neonStory.totalStakes,
    seasonsCount: neonStory.seasonsCount,
    closesAt: neonRound.closesAt,
    tags: ["noir", "horror"],
    canonical: neonCanonical,
    proposals: neonProposals,
    seasons: neonSeasons,
    contributorsList: neonContributors,
  },
  {
    id: "saltwater-gospel",
    title: "saltwater gospel",
    tagline: "a coastal town wakes to a tide flowing the wrong way.",
    synopsis: "a preacher vanishes. the tide reverses. the town keeps writing what happens next.",
    author: "@mira",
    gradient: "from-sky-200/50 via-emerald-100/40 to-slate-200/40",
    cover: saltwaterCover.url,
    currentBeat: extraStoryData["saltwater-gospel"].canonical.at(-1)!.text,
    status: "new",
    contributors: 47,
    stakes: "1.2k",
    seasonsCount: 1,
    closesAt: extraStoryData["saltwater-gospel"].closesAt,
    tags: ["literary", "mystery"],
    canonical: extraStoryData["saltwater-gospel"].canonical,
    proposals: extraStoryData["saltwater-gospel"].proposals,
    seasons: [
      { id: "s01", number: "01", title: "the wrong tide", status: "live", contributors: 47, branches: 12, stakes: "1.2k" },
      { id: "s02", number: "02", title: "the preacher's name", status: "upcoming", contributors: 0, branches: 0, stakes: "—" },
    ],
  },
  {
    id: "the-long-quiet",
    title: "the long quiet",
    tagline: "every radio on earth stopped playing music at the same time.",
    synopsis: "for three weeks, only one sound on every frequency. the world is trying to write its way out.",
    author: "@vance",
    gradient: "from-zinc-300/50 via-amber-100/40 to-stone-200/40",
    cover: longQuietCover.url,
    currentBeat: extraStoryData["the-long-quiet"].canonical.at(-1)!.text,
    status: "ending-soon",
    contributors: 218,
    stakes: "14.6k",
    seasonsCount: 3,
    closesAt: extraStoryData["the-long-quiet"].closesAt,
    tags: ["sci-fi", "mystery"],
    canonical: extraStoryData["the-long-quiet"].canonical,
    proposals: extraStoryData["the-long-quiet"].proposals,
    seasons: [
      { id: "s01", number: "01", title: "the first silence", status: "ended", contributors: 88, branches: 31, stakes: "5.2k" },
      { id: "s02", number: "02", title: "frequencies of grief", status: "ended", contributors: 71, branches: 26, stakes: "4.8k" },
      { id: "s03", number: "03", title: "what the dial wants", status: "live", contributors: 59, branches: 18, stakes: "4.6k" },
      { id: "s04", number: "04", title: "the broadcast back", status: "upcoming", contributors: 0, branches: 0, stakes: "—" },
    ],
  },
  {
    id: "low-orbit",
    title: "low orbit",
    tagline: "two astronauts. one message. the message keeps changing.",
    synopsis: "two crew aboard a research station start receiving messages dated from the future.",
    author: "@nyx",
    gradient: "from-violet-300/40 via-blue-200/40 to-cyan-200/30",
    cover: lowOrbitCover.url,
    currentBeat: extraStoryData["low-orbit"].canonical.at(-1)!.text,
    status: "live",
    contributors: 96,
    stakes: "5.8k",
    seasonsCount: 2,
    closesAt: extraStoryData["low-orbit"].closesAt,
    tags: ["sci-fi", "romance"],
    canonical: extraStoryData["low-orbit"].canonical,
    proposals: extraStoryData["low-orbit"].proposals,
    seasons: [
      { id: "s01", number: "01", title: "first contact, again", status: "ended", contributors: 54, branches: 21, stakes: "3.1k" },
      { id: "s02", number: "02", title: "the loop tightens", status: "live", contributors: 42, branches: 14, stakes: "2.7k" },
      { id: "s03", number: "03", title: "splashdown", status: "upcoming", contributors: 0, branches: 0, stakes: "—" },
    ],
  },
  {
    id: "before-the-static",
    title: "before the static",
    tagline: "the story everyone read in 2023. now archived. read it through.",
    synopsis: "the story that started fictionstreams. closed, canonical, perfect.",
    author: "@ghost_",
    gradient: "from-stone-300/40 via-neutral-200/40 to-zinc-200/40",
    cover: beforeStaticCover.url,
    currentBeat: extraStoryData["before-the-static"].canonical.at(-1)!.text,
    status: "ended",
    contributors: 312,
    stakes: "22.4k",
    seasonsCount: 4,
    tags: ["horror", "literary"],
    canonical: extraStoryData["before-the-static"].canonical,
    proposals: extraStoryData["before-the-static"].proposals,
    seasons: [
      { id: "s01", number: "01", title: "the dial moves alone", status: "ended", contributors: 92, branches: 38, stakes: "6.4k" },
      { id: "s02", number: "02", title: "rooms with no doors", status: "ended", contributors: 84, branches: 33, stakes: "5.9k" },
      { id: "s03", number: "03", title: "the second listener", status: "ended", contributors: 73, branches: 29, stakes: "5.2k" },
      { id: "s04", number: "04", title: "white noise, goodbye", status: "ended", contributors: 63, branches: 24, stakes: "4.9k" },
    ],
  },

];

const USER_STORIES_KEY = "fs_user_stories";

export function getUserStories(): Story[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(USER_STORIES_KEY);
    return raw ? (JSON.parse(raw) as Story[]) : [];
  } catch {
    return [];
  }
}

export function saveUserStory(s: Story) {
  if (typeof window === "undefined") return;
  const list = getUserStories();
  localStorage.setItem(USER_STORIES_KEY, JSON.stringify([s, ...list]));
}

export function getAllStories(): Story[] {
  return [...getUserStories(), ...stories];
}

export function getStory(id: string): Story | undefined {
  return getAllStories().find((s) => s.id === id);
}

