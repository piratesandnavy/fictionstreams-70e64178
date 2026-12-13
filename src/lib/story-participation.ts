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