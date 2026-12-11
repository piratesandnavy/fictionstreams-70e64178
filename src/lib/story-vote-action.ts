/** Selected votes can be withdrawn; unfinished expired rounds still accept votes. */
export function voteActionState(voted: boolean, closesAt: string | null, now: number) {
  const expired = closesAt !== null && Date.parse(closesAt) <= now;
  return { alreadyVoted: voted, expired, withdraw: voted };
}