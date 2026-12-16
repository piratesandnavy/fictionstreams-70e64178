import assert from "node:assert/strict";
import { it } from "node:test";
import { storyParticipation } from "./story-participation";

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
