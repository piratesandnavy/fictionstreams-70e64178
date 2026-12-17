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

export type CardStatus = { label: string; tone: "live" | "urgent" | "open" | "quiet" };

/** Resume only a known canon drop; missing or stale progress stays spoiler-free. */
export function storyCardExcerpt<T extends { id: string }>(canonical: T[], branchId?: string | null) {
  const index = branchId ? canonical.findIndex((drop) => drop.id === branchId) : -1;
  return {
    drop: canonical[index >= 0 ? index : 0],
    label: index >= 0 ? `Last read · Drop ${String(index + 1).padStart(2, "0")}` : "Opening drop",
  };
}

/** The single status pill on a story cover: says only what the round clock and proposals actually show. */
export function storyCardStatus(input: {
  completed: boolean;
  dropCount: number;
  proposalCount: number;
  phase: CountdownPhase;
  countdownLabel: string;
}): CardStatus {
  const { completed, dropCount, proposalCount, phase, countdownLabel } = input;
  if (completed) {
    return { label: `Completed · ${dropCount} ${dropCount === 1 ? "drop" : "drops"}`, tone: "quiet" };
  }
  if (proposalCount === 0) {
    return { label: dropCount <= 1 ? "New · Open for drops" : "Open for drops", tone: "open" };
  }
  const proposals = `${proposalCount} ${proposalCount === 1 ? "proposal" : "proposals"}`;
  if (phase === "live" || phase === "closing-soon") {
    return { label: `${countdownLabel} left · ${proposals}`, tone: phase === "closing-soon" ? "urgent" : "live" };
  }
  if (phase === "closed") return { label: `Awaiting votes · ${proposals}`, tone: "open" };
  return { label: `${proposals} competing`, tone: "open" };
}
