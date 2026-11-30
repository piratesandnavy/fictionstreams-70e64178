import assert from "node:assert/strict";
import { it } from "node:test";
import { pickQuorumWinner } from "./quorum";

it("does not pick a branch with fewer than 3 distinct voters, even with many stars", () => {
  assert.equal(pickQuorumWinner([{ branchId: "a", total: 500, voterCount: 2 }]), undefined);
});
it("picks a branch once 3 distinct voters back it", () => {
  assert.equal(pickQuorumWinner([
    { branchId: "a", total: 500, voterCount: 2 },
    { branchId: "b", total: 15, voterCount: 3 },
  ]), "b");
});
it("among quorum branches, unique votes win regardless of stars", () => {
  assert.equal(pickQuorumWinner([
    { branchId: "a", total: 20, voterCount: 4 },
    { branchId: "b", total: 40, voterCount: 3 },
  ]), "a");
});
it("stars cannot break a tied election", () => {
  assert.equal(pickQuorumWinner([
    { branchId: "a", total: 20, voterCount: 3 },
    { branchId: "b", total: 4000, voterCount: 3 },
  ]), undefined);
});
