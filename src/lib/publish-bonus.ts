export type PublishBonus = { granted: boolean; amount: number };

/** Only confirmed, positive grants may be presented as an earned reward. */
export function confirmedPublishBonus(bonus: PublishBonus | null): number | null {
  return bonus?.granted === true && bonus.amount > 0 ? bonus.amount : null;
}