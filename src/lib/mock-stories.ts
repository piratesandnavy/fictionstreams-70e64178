import { canonical as neonCanonical, proposals as neonProposals, seasons as neonSeasons, contributors as neonContributors, story as neonStory, type Branch, type Proposal, type Season, type Contributor } from "./mock-story";

export type Story = {
  id: string;
  title: string;
  tagline: string;
  gradient: string;
  currentBeat: string;
  status: "live" | "ended" | "upcoming" | "ending-soon" | "new";
  contributors: number;
  stakes: string;
  seasonsCount: number;
  // optional deep data (only for the-neon-drift in this prototype)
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
    gradient: "from-accent/30 via-rose-200/40 to-violet-300/40",
    currentBeat: neonCanonical[neonCanonical.length - 1].text,
    status: "live",
    contributors: neonStory.totalContributors,
    stakes: neonStory.totalStakes,
    seasonsCount: neonStory.seasonsCount,
    canonical: neonCanonical,
    proposals: neonProposals,
    seasons: neonSeasons,
    contributorsList: neonContributors,
  },
  {
    id: "saltwater-gospel",
    title: "saltwater gospel",
    tagline: "a coastal town wakes to a tide flowing the wrong way.",
    gradient: "from-sky-200/50 via-emerald-100/40 to-slate-200/40",
    currentBeat: "the tide came in sideways the night the preacher went missing.",
    status: "new",
    contributors: 47,
    stakes: "1.2k",
    seasonsCount: 1,
  },
  {
    id: "the-long-quiet",
    title: "the long quiet",
    tagline: "every radio on earth stopped playing music at the same time.",
    gradient: "from-zinc-300/50 via-amber-100/40 to-stone-200/40",
    currentBeat: "for three weeks, the only sound on every frequency was a slow human breath.",
    status: "ending-soon",
    contributors: 218,
    stakes: "14.6k",
    seasonsCount: 3,
  },
  {
    id: "low-orbit",
    title: "low orbit",
    tagline: "two astronauts. one message. the message keeps changing.",
    gradient: "from-violet-300/40 via-blue-200/40 to-cyan-200/30",
    currentBeat: "the transmission arrived in her own voice, dated six months from now.",
    status: "live",
    contributors: 96,
    stakes: "5.8k",
    seasonsCount: 2,
  },
  {
    id: "before-the-static",
    title: "before the static",
    tagline: "the story everyone read in 2023. now archived. read it through.",
    gradient: "from-stone-300/40 via-neutral-200/40 to-zinc-200/40",
    currentBeat: "she pressed play and the tape recorded over itself in real time.",
    status: "ended",
    contributors: 312,
    stakes: "22.4k",
    seasonsCount: 4,
  },
];

export function getStory(id: string): Story | undefined {
  return stories.find((s) => s.id === id);
}
