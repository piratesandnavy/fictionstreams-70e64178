import { test } from "node:test";
import assert from "node:assert/strict";
import { canEditBranch } from "./branch-grace";

test("editable within the first minute with no activity", () => {
  assert.equal(canEditBranch({ createdAtMs: 0, nowMs: 59_000, hasVotesOrBets: false }), true);
});
test("locks after sixty seconds", () => {
  assert.equal(canEditBranch({ createdAtMs: 0, nowMs: 60_000, hasVotesOrBets: false }), false);
});
test("locks as soon as someone votes or bets", () => {
  assert.equal(canEditBranch({ createdAtMs: 0, nowMs: 5_000, hasVotesOrBets: true }), false);
});
