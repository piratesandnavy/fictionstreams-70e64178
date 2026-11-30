import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { proposalDue, votesDue } from "./ai-coauthors";

const ai = { maya: "m", julian: "j" };
const H = 3600_000;

describe("proportional AI proposals", () => {
  it("waits 20% of a 1h cadence (12 min) before the first branch", () => {
    const base = { cadenceHours: 1, firstSeenAt: 0, proposals: [], aiUserIds: ai, aiProposed: [] };
    assert.equal(proposalDue({ ...base, now: 11 * 60_000 }), null);
    assert.notEqual(proposalDue({ ...base, now: 12 * 60_000 }), null);
  });
  it("uses a 3 minute minimum for very fast cadences", () => {
    const base = { cadenceHours: 0.1, firstSeenAt: 0, proposals: [], aiUserIds: ai, aiProposed: [] };
    assert.equal(proposalDue({ ...base, now: 2 * 60_000 }), null);
    assert.notEqual(proposalDue({ ...base, now: 3 * 60_000 }), null);
  });
  it("counters a lone branch at 35% with the other persona and never adds a third", () => {
    const one = { cadenceHours: 1, firstSeenAt: 0, aiUserIds: ai, proposals: [{ id: "b", authorId: "m" }], aiProposed: ["maya" as const] };
    assert.equal(proposalDue({ ...one, now: 0.3 * H }), null);
    assert.equal(proposalDue({ ...one, now: 0.35 * H }), "julian");
    assert.equal(proposalDue({ ...one, now: H, proposals: [{ id: "a", authorId: "h" }, { id: "b", authorId: "m" }] }), null);
  });
});

describe("AI quorum votes", () => {
  const base = { cadenceHours: 1, closesAt: H, quorum: 3, aiUserIds: ai, proposals: [{ id: "a", authorId: "h1" }, { id: "b", authorId: "h2" }] };
  it("holds votes until the last 25% of the clock", () => {
    const votes = [{ userId: "h3", branchId: "a" }, { userId: "h4", branchId: "a" }];
    assert.deepEqual(votesDue({ ...base, now: 0.7 * H, votes }), []);
    assert.deepEqual(votesDue({ ...base, now: 0.76 * H, votes }), [{ persona: "maya", branchId: "a" }]);
  });
  it("never votes when no human has voted", () => {
    assert.deepEqual(votesDue({ ...base, now: H, votes: [] }), []);
  });
  it("never votes for its own branch", () => {
    const own = { ...base, proposals: [{ id: "a", authorId: "m" }], now: H, votes: [{ userId: "h", branchId: "a" }] };
    assert.deepEqual(votesDue(own), [{ persona: "julian", branchId: "a" }]);
  });
});
