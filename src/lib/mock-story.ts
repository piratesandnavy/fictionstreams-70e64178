export type Alternate = {
  id: string;
  text: string;
  author: string;
  votePct: number;
};

export type BranchNote = {
  id: string;
  author: string;
  text: string;
  when: string;
  replies?: BranchNote[];
};


export type Branch = {
  id: string;
  text: string;
  author: string;
  stakes: string;
  weight: "high" | "mid" | "low";
  alternates?: Alternate[];
  beat?: string;
  reactions?: Record<string, number>;
  notes?: BranchNote[];
};

export type Proposal = {
  id: string;
  text: string;
  author: string;
  beat: string;
  votePct: number;
  trending?: boolean;
};

export type Contributor = {
  handle: string;
  hue: string;
  bio: string;
  accepted: number;
  earned: string;
  winRate: number;
  recent: { id: string; text: string; stakes: string }[];
};

export const contributors: Contributor[] = [
  {
    handle: "@mira",
    hue: "bg-amber-200",
    bio: "writes from a payphone in oregon. ex-screenwriter.",
    accepted: 23,
    earned: "8.4k",
    winRate: 71,
    recent: [
      { id: "c1", text: "the static on the radio didn't sound like noise anymore...", stakes: "8.4k" },
      { id: "m2", text: "she counted the streetlights backwards from seventeen.", stakes: "2.1k" },
      { id: "m3", text: "the diner only served coffee after midnight.", stakes: "1.8k" },
      { id: "m4", text: "her hands smelled like gasoline and lavender.", stakes: "1.2k" },
    ],
  },
  {
    handle: "@0xlyra",
    hue: "bg-rose-200",
    bio: "horror in 280 characters. yes, only that.",
    accepted: 17,
    earned: "5.9k",
    winRate: 63,
    recent: [
      { id: "c2", text: "i turned the dial, but the breath followed me...", stakes: "3.1k" },
      { id: "l2", text: "the mirror in room 4 showed yesterday.", stakes: "2.0k" },
      { id: "l3", text: "every clock in the motel read 3:47.", stakes: "0.9k" },
    ],
  },
  {
    handle: "@ghost_",
    hue: "bg-zinc-300",
    bio: "anonymous. probably. been here since season 00.",
    accepted: 31,
    earned: "11.2k",
    winRate: 58,
    recent: [
      { id: "c3", text: "the neon sign of a motel bled pink across the windshield...", stakes: "5.2k" },
      { id: "g2", text: "he learned not to count the doors twice.", stakes: "3.8k" },
    ],
  },
  {
    handle: "@koda",
    hue: "bg-emerald-200",
    bio: "wildlife photographer. writes between shifts.",
    accepted: 9,
    earned: "2.3k",
    winRate: 44,
    recent: [
      { id: "k1", text: "the engine died without a sound, leaving only ozone.", stakes: "1.1k" },
      { id: "k2", text: "deer crossed the road like nothing was wrong.", stakes: "0.7k" },
    ],
  },
  {
    handle: "@vance",
    hue: "bg-sky-200",
    bio: "tech writer by day, ghost stories by night.",
    accepted: 14,
    earned: "4.7k",
    winRate: 67,
    recent: [
      { id: "v1", text: "a hand pressed against the passenger window from the outside.", stakes: "2.4k" },
      { id: "v2", text: "the gps insisted he was already home.", stakes: "1.6k" },
    ],
  },
  {
    handle: "@nyx",
    hue: "bg-violet-200",
    bio: "poet. likes when the lights go out.",
    accepted: 19,
    earned: "6.1k",
    winRate: 70,
    recent: [
      { id: "c4", text: "room 4. the key was warm, like someone had been holding it for me.", stakes: "1.8k" },
      { id: "n2", text: "the radio whispered my name, then my mother's.", stakes: "1.3k" },
    ],
  },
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
  synopsis:
    "a one-night drive through a desert that won't end. every beat written by someone different. canon decided by stake.",
  author: "@ghost_",
  seasonsCount: 5,
  totalStakes: "27.1k",
  totalContributors: 412,
};

// rolling near-future close so the timer always feels alive
const closeInHours = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();
export const round = {
  closesAt: closeInHours(2.4),
};

export const canonical: Branch[] = [
  {
    id: "c1",
    text: "the static on the radio didn't sound like noise anymore. it sounded like breathing, rhythmic and heavy against the dashboard.",
    author: "@mira",
    stakes: "8.4k",
    weight: "high",
    beat: "#sensory",
    reactions: { chills: 32, gasp: 8, perfect: 14, dark: 21 },
    notes: [
      { id: "n1", author: "@nyx", text: "the rhythm detail makes it.", when: "1d" },
      { id: "n2", author: "@vance", text: "read this three times. still works.", when: "2d" },
    ],
    alternates: [
      { id: "c1a1", text: "the radio cut out completely, leaving only the hum of tires on wet asphalt.", author: "@koda", votePct: 22 },
      { id: "c1a2", text: "the dj's voice slurred into a language i almost recognized.", author: "@vance", votePct: 14 },
    ],
  },
  {
    id: "c2",
    text: "i turned the dial, but the breath followed me. it wasn't coming from the speakers. it was coming from the empty passenger seat.",
    author: "@0xlyra",
    stakes: "3.1k",
    weight: "mid",
    beat: "#twist",
    reactions: { chills: 18, gasp: 24, perfect: 9, dark: 12 },
    notes: [
      { id: "n3", author: "@ghost_", text: "the pivot to the seat. brutal.", when: "1d" },
    ],
    alternates: [
      { id: "c2a1", text: "i turned the dial and the breathing got faster, matching mine without trying.", author: "@nyx", votePct: 31 },
      { id: "c2a2", text: "i pulled the cord and the radio kept playing.", author: "@ghost_", votePct: 18 },
      { id: "c2a3", text: "the breathing stopped the moment i looked over.", author: "@koda", votePct: 9 },
    ],
  },
  {
    id: "c3",
    text: "the neon sign of a motel bled pink across the windshield. vacancy. of course there was. there always is when you need one.",
    author: "@ghost_",
    stakes: "5.2k",
    weight: "mid",
    beat: "#sensory",
    reactions: { chills: 11, gasp: 4, perfect: 22, dark: 7 },
    alternates: [
      { id: "c3a1", text: "a gas station appeared where no gas station should have been.", author: "@mira", votePct: 26 },
      { id: "c3a2", text: "the road forked, and both directions felt wrong.", author: "@vance", votePct: 17 },
    ],
  },
  {
    id: "c4",
    text: "room 4. the key was warm, like someone had been holding it for me.",
    author: "@nyx",
    stakes: "1.8k",
    weight: "low",
    beat: "#revelation",
    reactions: { chills: 9, gasp: 3, perfect: 6, dark: 4 },
    notes: [
      { id: "n4", author: "@mira", text: "warm key. simple, awful, perfect.", when: "3h" },
    ],
    alternates: [
      { id: "c4a1", text: "the clerk handed me a key but didn't look up. didn't seem to be breathing.", author: "@0xlyra", votePct: 29 },
    ],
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

// pool to recycle after a round closes
export const proposalPool: Proposal[] = [
  { id: "pp1", text: "the door to room 4 was already open a finger's width.", author: "@mira", beat: "#tension", votePct: 8 },
  { id: "pp2", text: "inside, the bed was made. perfectly. like a photograph.", author: "@ghost_", beat: "#sensory", votePct: 15 },
  { id: "pp3", text: "i set my bag down and the lamp turned itself on.", author: "@vance", beat: "#twist", votePct: 22, trending: true },
  { id: "pp4", text: "the bible in the drawer was open to a page i didn't recognize.", author: "@0xlyra", beat: "#revelation", votePct: 11 },
];

export const BEAT_TAGS = ["#sensory", "#twist", "#revelation", "#character", "#action"];

export const openingSubmissions: Proposal[] = [
  { id: "o1", text: "the tide came in sideways the night the preacher went missing.", author: "@mira", beat: "#opening", votePct: 34, trending: true },
  { id: "o2", text: "salt got into everything that summer — the bread, the bibles, the wounds.", author: "@nyx", beat: "#opening", votePct: 22 },
  { id: "o3", text: "we buried him on a thursday. he came back wednesday.", author: "@ghost_", beat: "#opening", votePct: 18 },
  { id: "o4", text: "the ocean stopped making sound on the third day of the storm.", author: "@vance", beat: "#opening", votePct: 14 },
  { id: "o5", text: "every house on our street had the same dream.", author: "@0xlyra", beat: "#opening", votePct: 9 },
];
