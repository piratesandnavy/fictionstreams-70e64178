export type Branch = {
  id: string;
  text: string;
  author: string;
  stakes: string;
  weight: "high" | "mid" | "low";
};

export type Proposal = {
  id: string;
  text: string;
  author: string;
  beat: string;
  votePct: number;
  trending?: boolean;
};

export const contributors = [
  { handle: "@mira", hue: "bg-amber-200" },
  { handle: "@0xlyra", hue: "bg-rose-200" },
  { handle: "@ghost_", hue: "bg-zinc-300" },
  { handle: "@koda", hue: "bg-emerald-200" },
  { handle: "@vance", hue: "bg-sky-200" },
  { handle: "@nyx", hue: "bg-violet-200" },
];

export type Season = {
  id: string;
  number: string;
  title: string;
  status: "live" | "ended" | "upcoming";
  contributors: number;
  branches: number;
  stakes: string;
};

export const seasons: Season[] = [
  { id: "s01", number: "01", title: "the neon drift", status: "live", contributors: 142, branches: 38, stakes: "8.4k" },
  { id: "s02", number: "02", title: "saltwater gospel", status: "upcoming", contributors: 0, branches: 0, stakes: "—" },
  { id: "s00", number: "00", title: "before the static", status: "ended", contributors: 89, branches: 64, stakes: "12.1k" },
  { id: "sm1", number: "m1", title: "the basement tapes", status: "ended", contributors: 51, branches: 22, stakes: "3.9k" },
  { id: "sm2", number: "m2", title: "no signal, vol. i", status: "ended", contributors: 47, branches: 19, stakes: "2.7k" },
];

export const story = {
  title: "the neon drift",
  tagline: "a slowburn road horror, written by everyone.",
  seasonsCount: 5,
  totalStakes: "27.1k",
  totalContributors: 412,
};

export const canonical: Branch[] = [
  {
    id: "c1",
    text: "the static on the radio didn't sound like noise anymore. it sounded like breathing, rhythmic and heavy against the dashboard.",
    author: "@mira",
    stakes: "8.4k",
    weight: "high",
  },
  {
    id: "c2",
    text: "i turned the dial, but the breath followed me. it wasn't coming from the speakers. it was coming from the empty passenger seat.",
    author: "@0xlyra",
    stakes: "3.1k",
    weight: "mid",
  },
  {
    id: "c3",
    text: "the neon sign of a motel bled pink across the windshield. vacancy. of course there was. there always is when you need one.",
    author: "@ghost_",
    stakes: "5.2k",
    weight: "mid",
  },
  {
    id: "c4",
    text: "room 4. the key was warm, like someone had been holding it for me.",
    author: "@nyx",
    stakes: "1.8k",
    weight: "low",
  },
];

export const proposals: Proposal[] = [
  {
    id: "p1",
    text: "the engine died without a sound, leaving only the smell of ozone and wet pavement.",
    author: "@koda",
    beat: "#sensory",
    votePct: 12,
  },
  {
    id: "p2",
    text: "a hand pressed against the passenger window from the outside, translucent and glowing.",
    author: "@vance",
    beat: "#twist",
    votePct: 48,
    trending: true,
  },
  {
    id: "p3",
    text: "the radio whispered my name, then my mother's, then a name i'd never told anyone.",
    author: "@nyx",
    beat: "#revelation",
    votePct: 27,
  },
];

export const BEAT_TAGS = ["#sensory", "#twist", "#revelation", "#character", "#action"];
