import { canonical as neonCanonical, proposals as neonProposals, seasons as neonSeasons, contributors as neonContributors, story as neonStory, round as neonRound, type Branch, type Proposal, type Season, type Contributor } from "./mock-story";
import { extraStoryData } from "./mock-stories-data";
import neonCover from "@/assets/covers/neon-drift.jpg.asset.json";
import saltwaterCover from "@/assets/covers/saltwater.jpg.asset.json";
import longQuietCover from "@/assets/covers/long-quiet.jpg.asset.json";
import lowOrbitCover from "@/assets/covers/low-orbit.jpg.asset.json";
import beforeStaticCover from "@/assets/covers/before-static.jpg.asset.json";

const inHours = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();

export type StoryTag = "noir" | "horror" | "sci-fi" | "literary" | "mystery" | "romance";

export type Story = {
  id: string;
  title: string;
  tagline: string;
  synopsis?: string;
  author: string;
  gradient: string;
  cover: string;
  currentBeat: string;
  status: "live" | "ended" | "upcoming" | "ending-soon" | "new";
  contributors: number;
  stakes: string;
  seasonsCount: number;
  closesAt?: string;
  tags: StoryTag[];
  canonical?: Branch[];
  proposals?: Proposal[];
  seasons?: Season[];
  contributorsList?: Contributor[];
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
    currentBeat: "the tide came in sideways the night the preacher went missing.",
    status: "new",
    contributors: 47,
    stakes: "1.2k",
    seasonsCount: 1,
    closesAt: inHours(18),
    tags: ["literary", "mystery"],
  },
  {
    id: "the-long-quiet",
    title: "the long quiet",
    tagline: "every radio on earth stopped playing music at the same time.",
    synopsis: "for three weeks, only one sound on every frequency. the world is trying to write its way out.",
    author: "@vance",
    gradient: "from-zinc-300/50 via-amber-100/40 to-stone-200/40",
    cover: longQuietCover.url,
    currentBeat: "for three weeks, the only sound on every frequency was a slow human breath.",
    status: "ending-soon",
    contributors: 218,
    stakes: "14.6k",
    seasonsCount: 3,
    closesAt: inHours(0.6),
    tags: ["sci-fi", "mystery"],
  },
  {
    id: "low-orbit",
    title: "low orbit",
    tagline: "two astronauts. one message. the message keeps changing.",
    synopsis: "two crew aboard a research station start receiving messages dated from the future.",
    author: "@nyx",
    gradient: "from-violet-300/40 via-blue-200/40 to-cyan-200/30",
    cover: lowOrbitCover.url,
    currentBeat: "the transmission arrived in her own voice, dated six months from now.",
    status: "live",
    contributors: 96,
    stakes: "5.8k",
    seasonsCount: 2,
    closesAt: inHours(6.2),
    tags: ["sci-fi", "romance"],
  },
  {
    id: "before-the-static",
    title: "before the static",
    tagline: "the story everyone read in 2023. now archived. read it through.",
    synopsis: "the story that started fictionstreams. closed, canonical, perfect.",
    author: "@ghost_",
    gradient: "from-stone-300/40 via-neutral-200/40 to-zinc-200/40",
    cover: beforeStaticCover.url,
    currentBeat: "she pressed play and the tape recorded over itself in real time.",
    status: "ended",
    contributors: 312,
    stakes: "22.4k",
    seasonsCount: 4,
    tags: ["horror", "literary"],
  },
];

export function getStory(id: string): Story | undefined {
  return stories.find((s) => s.id === id);
}

