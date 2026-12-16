import type { CountdownPhase } from "./use-countdown";

export function storyParticipation(completed: boolean, proposalCount: number, phase: CountdownPhase) {
  if (completed) return "lounge";
  if (proposalCount === 0) return "propose";
  if (phase === "closed" || phase === "pending") return "review";
  return "vote";
}

export const PARTICIPATION_LABELS = {
  lounge: "Join the Lounge",
  propose: "Propose next drop",
  review: "Review branches",
  vote: "Vote on next drop",
} as const;
/** A story belongs in "vote now" only while its round clock is still running and there is something to vote on. */
export function hasOpenVote(
  story: { closesAt?: string | null; status?: string; proposals?: unknown[] | null },
  nowMs: number,
) {
  if (!story.closesAt || story.status === "ended" || (story.proposals?.length ?? 0) === 0) return false;
  return new Date(story.closesAt).getTime() > nowMs;
}
