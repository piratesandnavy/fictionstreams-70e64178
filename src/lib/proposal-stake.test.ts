import assert from "node:assert/strict";
import { it } from "node:test";
import { canAffordProposalStake, DEFAULT_PROPOSAL_STAKE, PROPOSAL_STAKES } from "./proposal-stake.ts";

it("restores the original proposal stake selection and 10-star default", () => {
  assert.equal(DEFAULT_PROPOSAL_STAKE, 10);
  assert.deepEqual(PROPOSAL_STAKES, [5, 10, 25, 50, 100, 200]);
});

it("allows only positive whole-star stakes within the wallet balance", () => {
  assert.equal(canAffordProposalStake(25, 25), true);
  assert.equal(canAffordProposalStake(25, 24), false);
  assert.equal(canAffordProposalStake(0, 25), false);
  assert.equal(canAffordProposalStake(-5, 25), false);
  assert.equal(canAffordProposalStake(5.5, 25), false);
});