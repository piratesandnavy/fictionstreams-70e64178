export type Bet = { id: string; branchId: string; amount: number };

/** Stake returned plus a proportional share of losing bets, conserved to cents. */
export function pooledPayouts(bets: Bet[], winnerBranchId: string): Map<string, number> {
  const winners = bets.filter((b) => b.branchId === winnerBranchId);
  const winning = winners.reduce((n, b) => n + b.amount, 0);
  if (winning === 0) return new Map(bets.map((b) => [b.id, b.amount]));
  const losingCents = Math.round(bets.filter((b) => b.branchId !== winnerBranchId).reduce((n, b) => n + b.amount, 0) * 100);
  const shares = winners.map((b) => {
    const exact = b.amount / winning * losingCents;
    return { ...b, bonus: Math.floor(exact), fraction: exact - Math.floor(exact) };
  }).sort((a, b) => b.fraction - a.fraction || a.id.localeCompare(b.id));
  const remainder = losingCents - shares.reduce((n, b) => n + b.bonus, 0);
  const result = new Map(bets.map((b) => [b.id, 0]));
  shares.forEach((b, i) => result.set(b.id, (Math.round(b.amount * 100) + b.bonus + (i < remainder ? 1 : 0)) / 100));
  return result;
}

export function canSwitchVote(closesAt: string | null, now: number): boolean {
  return closesAt !== null && now < Date.parse(closesAt);
}

export function projectedPoolPayout(amount: number, branchPool: number, totalPool: number) {
  return branchPool > 0 ? Math.floor(amount / branchPool * totalPool * 100) / 100 : amount;
}