import { useState } from "react";
import type { Proposal } from "@/lib/mock-story";

export function PendingProposal({ proposal }: { proposal: Proposal }) {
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

  return (
    <div
      className={`p-5 rounded-2xl space-y-3 transition-all ${
        trending
          ? "ring-1 ring-accent/30 bg-accent/5"
          : "ring-1 ring-foreground/5 bg-card/40"
      }`}
    >
      <p
        className={`text-base font-serif text-pretty leading-relaxed ${
          trending ? "text-foreground/90" : "text-foreground/75"
        }`}
      >
        {proposal.text}
      </p>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`px-2 py-0.5 rounded-full text-[9px] font-medium lowercase ${
              trending
                ? "bg-accent/15 text-accent-foreground"
                : "bg-foreground/5 text-foreground/55"
            }`}
          >
            {proposal.beat}
          </span>
          <span className="text-[10px] text-foreground/40">{proposal.author}</span>
        </div>
        <button
          onClick={handleVote}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-medium transition-all active:scale-95 ${
            pulse ? "scale-105" : ""
          } ${
            trending
              ? "bg-accent text-accent-foreground shadow-sm ring-1 ring-accent"
              : "bg-card ring-1 ring-black/5 hover:ring-accent/50"
          } ${voted ? "opacity-80" : ""}`}
        >
          <span>{voted ? "voted" : trending ? "stake" : "vote"}</span>
          <span className={`text-[10px] ${trending ? "opacity-80" : "text-foreground/40"}`}>
            {pct}%
          </span>
        </button>
      </div>
    </div>
  );
}
