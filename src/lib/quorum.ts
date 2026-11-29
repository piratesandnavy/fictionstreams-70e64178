/** A branch needs this many distinct voters before it can become canon. */
export const CANON_QUORUM = 3;

export type QuorumTally = { branchId: string; total: number; voterCount: number };

/**
 * Winner among branches that reached the voter quorum: most stars, then most
 * voters. Returns undefined when no branch has reached quorum, meaning the
 * round must keep waiting for votes.
 */
export function pickQuorumWinner(tallies: QuorumTally[], quorum = CANON_QUORUM) {
  return tallies
    .filter((t) => t.voterCount >= quorum)
    .sort((a, b) => b.total - a.total || b.voterCount - a.voterCount)[0]?.branchId;
}

/** Highest distinct-voter count across branches, for "x/3" progress. */
export function bestVoterCount(counts: number[]) {
  return counts.reduce((m, c) => Math.max(m, c), 0);
}
