import { useState } from "react";
import type { Proposal } from "@/lib/mock-story";
import { AuthorLink } from "./AuthorLink";
import { cn } from "@/lib/utils";

export function PendingProposal({
  proposal,
  closesIn,
}: {
  proposal: Proposal;
  closesIn?: string;
}) {
  const [pct, setPct] = useState(proposal.votePct);
  const [voted, setVoted] = useState(false);
  const [pulse, setPulse] = useState(false);

  const handleVote = () => {
    if (voted) return;
    setVoted(true);
    setPct((p) => Math.min(99, p + 3));
    setPulse(true);
    setTimeout(() => setPulse(false), 400);
  };

  const trending = proposal.trending;
  const quorum = Math.min(100, Math.round((pct / 50) * 100));

  return (
    <div
      className={cn(
        "p-5 rounded-2xl space-y-3 transition-all",
        trending
          ? "ring-1 ring-accent/30 bg-accent/5"
          : "ring-1 ring-foreground/5 bg-card/40",
      )}
    >
      <p
        className={cn(
          "text-base font-serif text-pretty leading-relaxed",
          trending ? "text-foreground/90" : "text-foreground/75",
        )}
      >
        {proposal.text}
      </p>

      {/* quorum bar */}
      <div className="h-0.5 rounded-full bg-foreground/5 overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            trending ? "bg-accent" : "bg-foreground/30",
          )}
          style={{ width: `${quorum}%` }}
        />
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={cn(
              "px-2 py-0.5 rounded-full text-[9px] font-medium lowercase shrink-0",
              trending
                ? "bg-accent/15 text-accent-foreground"
                : "bg-foreground/5 text-foreground/55",
            )}
          >
            {proposal.beat}
          </span>
          <span className="text-[10px] text-foreground/40 truncate">
            <AuthorLink handle={proposal.author} />
          </span>
          {closesIn && (
            <span className="text-[10px] text-foreground/30 lowercase tabular-nums shrink-0">
              · closes in {closesIn}
            </span>
          )}
        </div>
        <button
          onClick={handleVote}
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-medium transition-all active:scale-95 shrink-0",
            pulse && "scale-105",
            trending
              ? "bg-accent text-accent-foreground shadow-sm ring-1 ring-accent"
              : "bg-card ring-1 ring-black/5 hover:ring-accent/50",
            voted && "opacity-80",
          )}
        >
          <span>{voted ? "voted" : trending ? "stake" : "vote"}</span>
          <span className={cn("text-[10px] tabular-nums", trending ? "opacity-80" : "text-foreground/40")}>
            {pct}%
          </span>
        </button>
      </div>
    </div>
  );
}
