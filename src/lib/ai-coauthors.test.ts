import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildContinuityBeats,
  buildResidentDropPrompt,
  isAiResidentHandle,
  PERSONA_KEYS,
  proposalDue,
  votesDue,
} from "./ai-coauthors";

const ai = { maya: "m", julian: "j", silas: "s" };
const H = 3600_000;

const promptContext = {
  title: "The Red Note",
  tagline: "A message changes hands.",
  genres: ["Mystery"],
  cast: "Mara: cautious courier",
  genesisHook: "Mara accepted the sealed red note.",
  canon: [
    "Mara crossed the platform.",
    "The stranger called her by another name.",
    "She noticed the seal was already open.",
  ],
  rivals: ["Mara confronts the stranger."],
};

describe("proportional AI proposals", () => {
  it("waits exactly 1 hour on a 24-hour cadence before the first branch", () => {
    const base = { cadenceHours: 24, firstSeenAt: 0, proposals: [], aiUserIds: ai, aiProposed: [] };
    assert.equal(proposalDue({ ...base, now: H - 1 }), null);
    assert.notEqual(proposalDue({ ...base, now: H }), null);
  });

  it("rotates round-opening proposals across all three residents", () => {
    const base = { cadenceHours: 24, proposals: [], aiUserIds: ai, aiProposed: [] };
    assert.equal(proposalDue({ ...base, firstSeenAt: 0, now: H }), "maya");
    assert.equal(proposalDue({ ...base, firstSeenAt: 60_000, now: 60_000 + H }), "julian");
    assert.equal(proposalDue({ ...base, firstSeenAt: 120_000, now: 120_000 + H }), "silas");
  });

  it("scales proposal waits proportionally on a 12-hour cadence", () => {
    const base = { cadenceHours: 12, firstSeenAt: 0, proposals: [], aiUserIds: ai, aiProposed: [] };
    assert.equal(proposalDue({ ...base, now: H / 2 - 1 }), null);
    assert.notEqual(proposalDue({ ...base, now: H / 2 }), null);
    const one = { ...base, proposals: [{ id: "b", authorId: "m" }], aiProposed: ["maya" as const] };
    assert.equal(proposalDue({ ...one, now: H - 1 }), null);
    assert.equal(proposalDue({ ...one, now: H }), "julian");
  });

  it("uses a 3 minute minimum for very fast cadences", () => {
    const base = {
      cadenceHours: 0.1,
      firstSeenAt: 0,
      proposals: [],
      aiUserIds: ai,
      aiProposed: [],
    };
    assert.equal(proposalDue({ ...base, now: 2 * 60_000 }), null);
    assert.notEqual(proposalDue({ ...base, now: 3 * 60_000 }), null);
    const one = { ...base, proposals: [{ id: "b", authorId: "m" }], aiProposed: ["maya" as const] };
    assert.equal(proposalDue({ ...one, now: 3 * 60_000 - 1 }), null);
    assert.equal(proposalDue({ ...one, now: 3 * 60_000 }), "julian");
  });

  it("counters a lone branch at 2 hours on a 24-hour cadence and never adds a third", () => {
    const one = {
      cadenceHours: 24,
      firstSeenAt: 0,
      aiUserIds: ai,
      proposals: [{ id: "b", authorId: "m" }],
      aiProposed: ["maya" as const],
    };
    assert.equal(proposalDue({ ...one, now: 2 * H - 1 }), null);
    assert.equal(proposalDue({ ...one, now: 2 * H }), "julian");
    assert.equal(
      proposalDue({
        ...one,
        now: 24 * H,
        proposals: [
          { id: "a", authorId: "h" },
          { id: "b", authorId: "m" },
        ],
      }),
      null,
    );
  });

  it("rotates counters against a human branch instead of always choosing Maya", () => {
    const one = {
      cadenceHours: 24,
      firstSeenAt: 120_000,
      aiUserIds: ai,
      proposals: [{ id: "b", authorId: "human" }],
      aiProposed: [],
    };
    assert.equal(proposalDue({ ...one, now: 120_000 + 2 * H }), "silas");
  });
});

describe("AI quorum votes", () => {
  const base = {
    cadenceHours: 1,
    closesAt: H,
    quorum: 3,
    aiUserIds: ai,
    proposals: [
      { id: "a", authorId: "h1" },
      { id: "b", authorId: "h2" },
    ],
  };

  it("holds votes until the last 25% of the clock", () => {
    const votes = [
      { userId: "h3", branchId: "a" },
      { userId: "h4", branchId: "a" },
    ];
    assert.deepEqual(votesDue({ ...base, now: 0.7 * H, votes }), []);
    assert.deepEqual(votesDue({ ...base, now: 0.76 * H, votes }), [
      { persona: "maya", branchId: "a" },
    ]);
  });

  it("never votes when no human has voted", () => {
    assert.deepEqual(votesDue({ ...base, now: H, votes: [] }), []);
  });

  it("never votes for its own branch and stops at quorum", () => {
    const own = {
      ...base,
      proposals: [{ id: "a", authorId: "m" }],
      now: H,
      votes: [{ userId: "h", branchId: "a" }],
    };
    assert.deepEqual(votesDue(own), [
      { persona: "julian", branchId: "a" },
      { persona: "silas", branchId: "a" },
    ]);
  });
});

describe("resident identities and writing context", () => {
  it("recognizes all three automated handles without exposing a fourth persona", () => {
    assert.deepEqual(PERSONA_KEYS, ["maya", "julian", "silas"]);
    assert.equal(isAiResidentHandle("@silas_mercer"), true);
    assert.equal(isAiResidentHandle("@ordinary_reader"), false);
  });

  it("orders three drops from setup through complication to the current cliffhanger", () => {
    assert.deepEqual(buildContinuityBeats(["Setup", "Turn", "Now"]), [
      { beat: -2, role: "setup / context", text: "Setup" },
      { beat: -1, role: "complication / turn", text: "Turn" },
      { beat: 0, role: "current cliffhanger", text: "Now" },
    ]);
  });

  it("passes the opening, all three ordered beats, cast and rivals into the model input", () => {
    const prompt = buildResidentDropPrompt("silas", promptContext);
    const input = JSON.parse(prompt.input) as {
      genesisHook: string;
      recentCanon: { beat: number; text: string }[];
      rivalProposals: string[];
      story: { cast: string };
    };
    assert.equal(input.genesisHook, promptContext.genesisHook);
    assert.deepEqual(
      input.recentCanon.map((beat) => beat.text),
      promptContext.canon,
    );
    assert.deepEqual(
      input.recentCanon.map((beat) => beat.beat),
      [-2, -1, 0],
    );
    assert.deepEqual(input.rivalProposals, promptContext.rivals);
    assert.equal(input.story.cast, promptContext.cast);
  });

  it("requires orthogonal alternatives only when a rival exists", () => {
    const counter = buildResidentDropPrompt("maya", promptContext).instructions;
    const opener = buildResidentDropPrompt("maya", { ...promptContext, rivals: [] }).instructions;
    assert.match(counter, /genuinely orthogonal vector/);
    assert.doesNotMatch(opener, /genuinely orthogonal vector/);
  });

  it("enforces continuity, immediate action and the cliché blacklist in every persona prompt", () => {
    for (const persona of PERSONA_KEYS) {
      const instructions = buildResidentDropPrompt(persona, promptContext).instructions;
      assert.match(instructions, /grammatical person, tense/);
      assert.match(instructions, /No time jumps, summaries or flashbacks/);
      assert.match(instructions, /immediate next physical action, spoken dialogue or revelation/);
      assert.match(instructions, /a shiver ran down their spine/);
      assert.match(instructions, /everything went black/);
    }
  });

  it("builds a different writing direction for each of the three personas", () => {
    const prompts = PERSONA_KEYS.map(
      (persona) => buildResidentDropPrompt(persona, promptContext).instructions,
    );
    assert.equal(new Set(prompts).size, 3);
  });
});
