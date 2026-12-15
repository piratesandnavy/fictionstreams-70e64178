import { CANON_QUORUM } from './quorum';

export type ArenaTally = { branchId: string; voterCount: number };

/** Public vote counts alone determine the leader; bets never break ties. */
export function arenaStanding(tallies: ArenaTally[]) {
  const best = Math.max(0, ...tallies.map(t => t.voterCount));
  const leaders = best > 0 ? tallies.filter(t => t.voterCount === best) : [];
  const tied = leaders.length > 1;
  const leaderId = leaders.length === 1 ? leaders[0]?.branchId : undefined;
  const needed = Math.max(0, CANON_QUORUM - best);
  const message = tied
    ? `Tied at ${best} ${best === 1 ? 'vote' : 'votes'} · a clear leader is needed`
    : best === 0 ? `Be the first to vote · ${CANON_QUORUM} votes needed for canon`
    : needed > 0 ? `Leader needs ${needed} more ${needed === 1 ? 'vote' : 'votes'} for quorum`
    : 'Quorum met · the leader must stay ahead to become canon';
  return { best, tied, leaderId, needed, message };
}

export function arenaUrgency(totalMs: number) {
  return totalMs <= 0 ? 'expired' : totalMs < 60_000 ? 'final-minute' : totalMs < 600_000 ? 'sprint' : 'normal';
}

/** Only a previously pending proposal becoming canon warrants an election celebration. */
export function newlyElected(previousCanon: string[], previousProposals: string[], canon: string[]) {
  const old = new Set(previousCanon);
  const pending = new Set(previousProposals);
  return canon.filter(id => !old.has(id) && pending.has(id));
}

/** Share of stars bet on losing branches paid to the winning drop's author. Mirrors settle_story_vote_round. */
export const WRITER_RAKE_PCT = 20;
export function writerRake(totalPool: number, winningPool: number): number {
  if (winningPool <= 0) return 0;
  return Math.floor(Math.max(0, totalPool - winningPool) * WRITER_RAKE_PCT / 100);
}
