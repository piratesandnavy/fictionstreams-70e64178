import assert from "node:assert/strict";
import { it } from "node:test";
import { canSwitchVote, pooledPayouts } from "./betting";

it("shares all losing bets in proportion to winning stakes, including returned stakes", () => {
  const result = pooledPayouts([
    { id: "a", branchId: "winner", amount: 100 },
    { id: "b", branchId: "winner", amount: 300 },
    { id: "c", branchId: "loser", amount: 200 },
  ], "winner");
  assert.equal(result.get("a"), 150);
  assert.equal(result.get("b"), 450);
  assert.equal(result.get("c"), 0);
});
it("never creates or discards stars through payout rounding", () => {
  const result = pooledPayouts([
    { id: "a", branchId: "winner", amount: 1 },
    { id: "b", branchId: "winner", amount: 1 },
    { id: "c", branchId: "winner", amount: 1 },
    { id: "d", branchId: "loser", amount: 1 },
  ], "winner");
  assert.equal(result.get("a"), 1.34);
  assert.equal([...result.values()].reduce((n, amount) => n + Math.round(amount * 100), 0), 400);
});
it("refunds bets when the elected branch has no bettors", () => {
  assert.equal(pooledPayouts([{ id: "a", branchId: "other", amount: 25 }], "winner").get("a"), 25);
});
it("allows switching only before the clock expires", () => {
  const close = "2026-11-30T01:00:00Z";
  assert.equal(canSwitchVote(close, Date.parse("2026-11-30T00:59:59Z")), true);
  assert.equal(canSwitchVote(close, Date.parse(close)), false);
});