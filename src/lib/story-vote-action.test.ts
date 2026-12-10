import assert from "node:assert/strict";
import { it } from "node:test";
import { voteActionState } from "./story-vote-action";

const close = "2026-12-10T08:00:00Z";
it("keeps a previous voter's action active when an unfinished clock expires", () => {
  assert.equal(voteActionState(true, close, Date.parse(close)).alreadyVoted, false);
});
it("keeps an uncast vote active after expiry", () => {
  assert.equal(voteActionState(false, close, Date.parse(close)).alreadyVoted, false);
});
it("does not offer duplicate votes during a running round", () => {
  assert.equal(voteActionState(true, close, Date.parse(close) - 1000).alreadyVoted, true);
});