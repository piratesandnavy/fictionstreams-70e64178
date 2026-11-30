import { CANON_QUORUM } from "@/lib/quorum";
import { useEffect, useState } from "react";
import type { Proposal } from "@/lib/mock-story";
import { AuthorLink } from "./AuthorLink";
import { StakePopover } from "./StakePopover";
import { CountdownPill } from "./CountdownPill";
import { useFsUi } from "./FsUiContext";
import { useWallet } from "@/lib/use-wallet";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useStoryVote } from "@/lib/use-story-vote";
import { canSwitchVote } from "@/lib/betting";
import { renderInline } from "@/lib/inline-md";

export function PendingProposal({
  proposal,
  storyId,
  closesAt,
  closed,
  peeking,
  sharePct,
  totalStake = 0,
  stakerCount = 0,
  voterCount = 0,
}: {
  proposal: Proposal;
  storyId: string;
  closesAt?: string;
  closed?: boolean;
  peeking?: boolean;
  sharePct?: number;
  totalStake?: number;
  stakerCount?: number;
  voterCount?: number;
}) {
  const serverPct = sharePct ?? proposal.votePct;
  const voteState = useStoryVote(storyId);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const voted = voteState.branchId === proposal.id;
  const switchLocked = !!voteState.branchId && !voted && !canSwitchVote(closesAt ?? null, now);
  const [myStake, setMyStake] = useState(0);
  const [lastLedgerId, setLastLedgerId] = useState<string | null>(null);
  const [pulse, setPulse] = useState(false);
  const [undoUntil, setUndoUntil] = useState<number | null>(null);
  const [remainingMs, setRemainingMs] = useState(0);
  const { user, openSignIn } = useFsUi();
  const { stake: stakeLedger, unstake } = useWallet();

  useEffect(() => {
    if (!undoUntil) return;
    const id = setInterval(() => {
      const left = undoUntil - Date.now();
      if (left <= 0) {
        setUndoUntil(null);
        setRemainingMs(0);
        clearInterval(id);
      } else {
        setRemainingMs(left);
      }
    }, 100);
    return () => clearInterval(id);
  }, [undoUntil]);

  const stake = (amount: number) => {
    if (closed) return;
    if (!user) { openSignIn(); return; }
    const id = stakeLedger({
      storyId,
      branchId: proposal.id,
      beatText: proposal.text,
      amount,
    });
    setLastLedgerId(id);
    setMyStake((s) => s + amount);
    setPulse(true);
    setTimeout(() => setPulse(false), 400);
    setUndoUntil(Date.now() + 8000);
  };

  const undo = () => {
    if (!undoUntil) return;
    if (lastLedgerId) unstake(lastLedgerId);
    setMyStake(0);
    setLastLedgerId(null);
    setUndoUntil(null);
    toast("stake undone.");
  };

  const pct = serverPct;
  const trending = voterCount > 0 && pct >= 40;
  const quorum = Math.min(100, Math.round(voterCount / CANON_QUORUM * 100));

  return (
    <div
      className={cn(
        "p-5 rounded-2xl space-y-3 transition-all [&>*]:transition-opacity [&>*]:duration-150 [&>*]:ease-out",
        peeking && "[&>*]:opacity-0 pointer-events-none",
        trending ? "border border-accent/40 bg-accent/10 shadow-sm" : "border border-border/80 bg-card shadow-sm",
        closed && "opacity-60",
      )}
    >
      <p
        className={cn(
          "text-base font-serif text-pretty leading-relaxed",
          trending ? "text-foreground/90" : "text-foreground/75",
        )}
      >
        {renderInline(proposal.text)}
      </p>

      <div className="h-0.5 rounded-full bg-foreground/5 overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            trending ? "bg-accent" : "bg-foreground/30",
            pulse && "scale-x-105",
          )}
          style={{ width: `${quorum}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <span
            className={cn(
              "px-2 py-0.5 rounded-full text-[9px] font-medium lowercase shrink-0",
              trending ? "bg-accent/15 text-accent-foreground" : "bg-foreground/5 text-foreground/55",
            )}
          >
            {proposal.beat}
          </span>
          <span className="text-[10px] text-foreground/40 truncate">
            <AuthorLink handle={proposal.author} />
          </span>
          {closesAt && !closed && <CountdownPill closesAt={closesAt} quorumVotes={voterCount} />}
          <span
            className={cn(
              "px-1.5 py-px rounded-full text-[10px] lowercase tabular-nums shrink-0",
              voterCount >= CANON_QUORUM ? "bg-accent/15 text-accent" : "bg-foreground/5 text-foreground/50",
            )}
            title={`needs ${CANON_QUORUM} voters to become canon`}
          >
            {voterCount >= CANON_QUORUM
              ? `${voterCount} votes`
              : `${voterCount}/${CANON_QUORUM} votes`}
          </span>
          {closed && <span className="text-[10px] text-foreground/40 lowercase">closed</span>}
          {totalStake > 0 && (
            <span className="text-[10px] text-foreground/45 lowercase tabular-nums">
              {totalStake}★ in bets · {stakerCount} {stakerCount === 1 ? "backer" : "backers"}
            </span>
          )}
          {myStake > 0 && (
            <span className="text-[10px] text-accent lowercase tabular-nums">
              you: {myStake} ★
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!closed && switchLocked && (
            <span
              role="status"
              className="inline-flex items-center h-8 px-3 rounded-full text-[11px] lowercase text-foreground/55 bg-foreground/5 ring-1 ring-foreground/10"
            >
              voting locked · clock ended
            </span>
          )}
          {!closed && !switchLocked && <Button size="sm" variant={voted ? "secondary" : "default"}
            disabled={voted || voteState.pending}
            onClick={() => voteState.vote(proposal.id)}
            aria-label={voted ? "Voted for this branch" : "Vote for this branch"}
            title="One free vote per round"
            className="h-8 px-3 text-[11px]">
            {voted ? "✓ voted" : voteState.branchId ? "switch vote" : "vote"}
          </Button>}
          {undoUntil ? (
            <Button variant="ghost"
              onClick={undo}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] lowercase ring-1 ring-foreground/20 hover:ring-foreground/40 tabular-nums"
            >
              undo · {Math.ceil(remainingMs / 1000)}s
            </Button>
          ) : (
            !closed && <StakePopover onStake={stake} label="bet" />
          )}
          <span
            className={cn(
              "text-[10px] tabular-nums",
              trending ? "text-accent" : "text-foreground/40",
            )}
          >
            {pct}%
          </span>
        </div>
      </div>
    </div>
  );
}
