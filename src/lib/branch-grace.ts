/** Writers may fix a freshly posted branch for this long, until anyone votes or bets on it. */
export const BRANCH_EDIT_WINDOW_MS = 60_000;
export const QUICK_BRANCH_MAX = 280;

export function branchEditMsLeft(createdAtMs: number, nowMs: number): number {
  return Math.max(0, createdAtMs + BRANCH_EDIT_WINDOW_MS - nowMs);
}

export function canEditBranch(input: { createdAtMs: number; nowMs: number; hasVotesOrBets: boolean }): boolean {
  return !input.hasVotesOrBets && branchEditMsLeft(input.createdAtMs, input.nowMs) > 0;
}
