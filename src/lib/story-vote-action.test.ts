import assert from "node:assert/strict";
import { it } from "node:test";
import { voteActionState } from "./story-vote-action";

const close = "2026-12-10T08:00:00Z";
it("tapping a selected vote withdraws it even after an unfinished clock expires", () => {
  assert.equal(voteActionState(true, close, Date.parse(close)).withdraw, true);
});
it("keeps an uncast vote active after expiry", () => {
  assert.equal(voteActionState(false, close, Date.parse(close)).alreadyVoted, false);
  assert.equal(voteActionState(false, close, Date.parse(close)).withdraw, false);
});
it("tapping a selected vote withdraws it during a running round", () => {
  assert.equal(voteActionState(true, close, Date.parse(close) - 1000).withdraw, true);
});