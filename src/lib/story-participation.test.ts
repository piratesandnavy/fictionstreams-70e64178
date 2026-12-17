import assert from "node:assert/strict";
import { it } from "node:test";
import { storyParticipation, storyCardExcerpt } from "./story-participation";

it("new readers see the opening drop rather than the latest drop", () => {
  const drops = [{ id: "opening" }, { id: "second" }, { id: "latest" }];
  assert.deepEqual(storyCardExcerpt(drops), { drop: drops[0], label: "Opening drop" });
});
it("returning readers see their last read drop and its number", () => {
  const drops = [{ id: "opening" }, { id: "second" }, { id: "third" }, { id: "fourth" }];
  assert.deepEqual(storyCardExcerpt(drops, "fourth"), { drop: drops[3], label: "Last read · Drop 04" });
  assert.equal(storyCardExcerpt(drops, "opening").label, "Last read · Drop 01");
});
it("stale progress and empty stories never expose a later drop", () => {
  const drops = [{ id: "opening" }, { id: "latest" }];
  assert.deepEqual(storyCardExcerpt(drops, "removed"), { drop: drops[0], label: "Opening drop" });
  assert.deepEqual(storyCardExcerpt([], "removed"), { drop: undefined, label: "Opening drop" });
});

it("completed stories lead to conversation regardless of remaining proposals", () => {
  assert.equal(storyParticipation(true, 2, "live"), "lounge");
});
it("stories without proposals invite a new idea instead of a vote", () => {
  assert.equal(storyParticipation(false, 0, "pending"), "propose");
  assert.equal(storyParticipation(false, 0, "closed"), "propose");
});
it("expired or unconfirmed countdowns lead to branch review without promising an open vote", () => {
  assert.equal(storyParticipation(false, 2, "closed"), "review");
  assert.equal(storyParticipation(false, 2, "pending"), "review");
});
it("running rounds with proposals invite voting", () => {
  assert.equal(storyParticipation(false, 2, "live"), "vote");
  assert.equal(storyParticipation(false, 2, "closing-soon"), "vote");
});
it("vote now lists only rounds whose clock is still running", async () => {
  const { hasOpenVote } = await import("./story-participation");
  const now = Date.parse("2026-12-16T03:00:00Z");
  const open = { closesAt: "2026-12-16T03:10:00Z", status: "live", proposals: [{}] };
  assert.equal(hasOpenVote(open, now), true);
  assert.equal(hasOpenVote({ ...open, closesAt: "2026-12-16T02:59:00Z" }, now), false);
  assert.equal(hasOpenVote({ ...open, proposals: [] }, now), false);
  assert.equal(hasOpenVote({ ...open, status: "ended" }, now), false);
  assert.equal(hasOpenVote({ ...open, closesAt: null }, now), false);
});
it("cover status shows the real time left, never a fixed hour", async () => {
  const { storyCardStatus } = await import("./story-participation");
  const base = { completed: false, dropCount: 3, proposalCount: 2 };
  assert.deepEqual(storyCardStatus({ ...base, phase: "closing-soon", countdownLabel: "14m 05s" }), {
    label: "14m 05s left · 2 proposals",
    tone: "urgent",
  });
  assert.equal(storyCardStatus({ ...base, phase: "live", countdownLabel: "5h 02m" }).label, "5h 02m left · 2 proposals");
  assert.equal(storyCardStatus({ ...base, proposalCount: 1, phase: "closed", countdownLabel: "closed" }).label, "Awaiting votes · 1 proposal");
  assert.equal(storyCardStatus({ ...base, phase: "pending", countdownLabel: "—" }).label, "2 proposals competing");
});
it("cover status separates new, open and completed stories", async () => {
  const { storyCardStatus } = await import("./story-participation");
  const idle = { completed: false, proposalCount: 0, phase: "pending" as const, countdownLabel: "—" };
  assert.equal(storyCardStatus({ ...idle, dropCount: 1 }).label, "New · Open for drops");
  assert.equal(storyCardStatus({ ...idle, dropCount: 4 }).label, "Open for drops");
  assert.equal(storyCardStatus({ ...idle, completed: true, proposalCount: 2, dropCount: 12 }).label, "Completed · 12 drops");
});
