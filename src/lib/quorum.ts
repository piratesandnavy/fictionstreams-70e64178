/** A branch needs this many distinct voters before it can become canon. */
export const CANON_QUORUM = 3;

export type QuorumTally = { branchId: string; total: number; voterCount: number };

/**
 * Canon is elected by unique votes only. Tied leaders and below-quorum
 * rounds wait for more votes; stars never break a tie.
 */
export function pickQuorumWinner(tallies: QuorumTally[], quorum = CANON_QUORUM) {
  const ranked = tallies
    .filter((t) => t.voterCount >= quorum)
    .sort((a, b) => b.voterCount - a.voterCount);
  const first = ranked[0];
  if (!first || first.voterCount === ranked[1]?.voterCount) return undefined;
  return first.branchId;
}

/** Highest distinct-voter count across branches, for "x/3" progress. */
export function bestVoterCount(counts: number[]) {
  return counts.reduce((m, c) => Math.max(m, c), 0);
}
