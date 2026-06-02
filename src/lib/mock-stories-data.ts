import type { Branch, Proposal } from "./mock-story";

const inHours = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();

type StoryRound = {
  canonical: Branch[];
  proposals: Proposal[];
  closesAt: string;
};

export const extraStoryData: Record<string, StoryRound> = {
  "saltwater-gospel": {
    closesAt: inHours(18),
    canonical: [
      {
        id: "sw-c1",
        text: "the tide came in sideways the night the preacher went missing. not in. not out. across, like it had somewhere else to be.",
        author: "@mira",
        stakes: "3.4k",
        weight: "high",
        beat: "#opening",
        reactions: { chills: 14, perfect: 9, dark: 6 },
      },
      {
        id: "sw-c2",
        text: "by morning the dock pilings were dry and the lighthouse keeper's bible was floating two miles inland, open to a page nobody recognized.",
        author: "@nyx",
        stakes: "2.1k",
        weight: "mid",
        beat: "#sensory",
      },
      {
        id: "sw-c3",
        text: "we called his name from the rocks until our voices went hoarse. the only thing that answered sounded like our own voices, two seconds later.",
        author: "@ghost_",
        stakes: "1.8k",
        weight: "low",
        beat: "#twist",
      },
    ],
    proposals: [
      { id: "sw-p1", text: "his coat washed up wrapped around a child no one in town had ever seen.", author: "@vance", beat: "#twist", votePct: 41, trending: true },
      { id: "sw-p2", text: "the tide turned again at noon. this time it pulled the church bell out to sea.", author: "@0xlyra", beat: "#sensory", votePct: 28 },
      { id: "sw-p3", text: "his sister found a sermon in his handwriting, dated next sunday.", author: "@koda", beat: "#revelation", votePct: 19 },
    ],
  },
  "the-long-quiet": {
    closesAt: inHours(0.6),
    canonical: [
      {
        id: "lq-c1",
        text: "for three weeks, the only sound on every frequency was a slow human breath. not loud. just steady. waiting for us to notice.",
        author: "@vance",
        stakes: "6.2k",
        weight: "high",
        beat: "#opening",
        reactions: { chills: 41, gasp: 12, perfect: 22, dark: 18 },
      },
      {
        id: "lq-c2",
        text: "the breath belonged to someone who had practiced. you could hear the count of it. four in, six out, the rhythm of a person trying not to be afraid.",
        author: "@mira",
        stakes: "4.0k",
        weight: "mid",
        beat: "#sensory",
      },
      {
        id: "lq-c3",
        text: "on day twenty-two it stopped mid-exhale. every radio on earth held the silence with it.",
        author: "@0xlyra",
        stakes: "3.7k",
        weight: "mid",
        beat: "#twist",
      },
    ],
    proposals: [
      { id: "lq-p1", text: "then a single word, in a child's voice: 'okay.'", author: "@nyx", beat: "#revelation", votePct: 52, trending: true },
      { id: "lq-p2", text: "the silence became a place. people began going there in their sleep.", author: "@ghost_", beat: "#twist", votePct: 26 },
      { id: "lq-p3", text: "every clock in my apartment was three seconds slow. then four. then nine.", author: "@koda", beat: "#tension", votePct: 14 },
    ],
  },
  "low-orbit": {
    closesAt: inHours(6.2),
    canonical: [
      {
        id: "lo-c1",
        text: "the transmission arrived in her own voice, dated six months from now. she was telling herself not to open the airlock.",
        author: "@nyx",
        stakes: "4.8k",
        weight: "high",
        beat: "#opening",
        reactions: { chills: 26, perfect: 15, dark: 8 },
      },
      {
        id: "lo-c2",
        text: "marin read the message twice and then erased it, the way you fold a note you do not want anyone to find on your body.",
        author: "@mira",
        stakes: "2.4k",
        weight: "mid",
        beat: "#character",
      },
      {
        id: "lo-c3",
        text: "the next message was from cal, and cal had been dead since launch.",
        author: "@vance",
        stakes: "3.1k",
        weight: "mid",
        beat: "#twist",
      },
    ],
    proposals: [
      { id: "lo-p1", text: "the audio was timestamped twenty minutes from now. she still had time to answer him.", author: "@0xlyra", beat: "#revelation", votePct: 44, trending: true },
      { id: "lo-p2", text: "she pressed her palm flat against the airlock glass. on the other side, the same palm pressed back.", author: "@ghost_", beat: "#twist", votePct: 31 },
      { id: "lo-p3", text: "the station's orbit had not decayed in nine months. nothing they sent up could explain that.", author: "@koda", beat: "#sensory", votePct: 11 },
    ],
  },
  "before-the-static": {
    closesAt: "",
    canonical: [
      {
        id: "bs-c1",
        text: "she pressed play and the tape recorded over itself in real time, swallowing the voice as it spoke. the voice did not seem to mind.",
        author: "@ghost_",
        stakes: "5.4k",
        weight: "high",
        beat: "#opening",
        reactions: { chills: 31, perfect: 28, dark: 14 },
      },
      {
        id: "bs-c2",
        text: "she rewound. there was nothing there. she had known, somehow, that there would be nothing there.",
        author: "@mira",
        stakes: "3.2k",
        weight: "mid",
        beat: "#character",
      },
      {
        id: "bs-c3",
        text: "the tape kept moving. the room got quieter. by the time she understood what was happening, she had already agreed to it.",
        author: "@nyx",
        stakes: "4.1k",
        weight: "high",
        beat: "#revelation",
        reactions: { chills: 19, perfect: 22, dark: 9 },
      },
      {
        id: "bs-c4",
        text: "in the morning the tape was blank and so was she. it was, depending on who you asked, either a tragedy or a deal honored on both sides.",
        author: "@vance",
        stakes: "3.8k",
        weight: "mid",
        beat: "#twist",
      },
    ],
    proposals: [],
  },
};
