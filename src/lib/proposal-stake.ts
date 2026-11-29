export const PROPOSAL_STAKES = [5, 10, 25, 50, 100, 200] as const;
export const DEFAULT_PROPOSAL_STAKE = 10;

export function canAffordProposalStake(amount: number, balance: number): boolean {
  return Number.isInteger(amount) && amount > 0 && amount <= balance;
}