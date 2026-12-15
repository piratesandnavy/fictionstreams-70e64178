import assert from 'node:assert/strict';
import { it } from 'node:test';
import { arenaStanding, arenaUrgency, newlyElected } from './voting-arena';

it('counts down the distinct votes needed for the three-vote quorum', () => {
  assert.equal(arenaStanding([{ branchId: 'a', voterCount: 2 }]).needed, 1);
  assert.equal(arenaStanding([{ branchId: 'a', voterCount: 3 }]).needed, 0);
  assert.equal(arenaStanding([{ branchId: 'a', voterCount: 5 }]).needed, 0);
});
it('marks only the unique vote leader, not any branch with a large share', () => {
  assert.equal(arenaStanding([{ branchId: 'a', voterCount: 2 }, { branchId: 'b', voterCount: 1 }]).leaderId, 'a');
});
it('never promises canon for tied leaders even above quorum', () => {
  const state = arenaStanding([{ branchId: 'a', voterCount: 3 }, { branchId: 'b', voterCount: 3 }]);
  assert.equal(state.leaderId, undefined);
  assert.equal(state.tied, true);
});
it('shows no leader before a vote is cast', () => {
  assert.equal(arenaStanding([{ branchId: 'a', voterCount: 0 }, { branchId: 'b', voterCount: 0 }]).leaderId, undefined);
});
it('uses final ten minutes and final minute boundaries without pulsing expired rounds', () => {
  assert.equal(arenaUrgency(600_000), 'normal');
  assert.equal(arenaUrgency(599_999), 'sprint');
  assert.equal(arenaUrgency(60_000), 'sprint');
  assert.equal(arenaUrgency(59_999), 'final-minute');
  assert.equal(arenaUrgency(0), 'expired');
});
it('celebrates a known pending proposal becoming canon, not old or unseen drops', () => {
  assert.deepEqual(newlyElected(['old'], ['winner', 'loser'], ['old', 'winner', 'unseen']), ['winner']);
  assert.deepEqual(newlyElected(['old', 'winner'], ['loser'], ['old', 'winner']), []);
});

import { writerRake } from "./voting-arena";
describe("writerRake", () => {
  test("pays 20% of the losing pool, whole stars", () => expect(writerRake(150, 50)).toBe(20));
  test("rounds down", () => expect(writerRake(59, 50)).toBe(1));
  test("nothing when no one backed the winner (refund)", () => expect(writerRake(100, 0)).toBe(0));
});
