import { CANON_QUORUM } from "@/lib/quorum";
import { useEffect, useState } from "react";
import type { Proposal } from "@/lib/mock-story";
import { AuthorLink } from "./AuthorLink";
import { ReportButton } from "./ReportButton";
import { StakePopover } from "./StakePopover";
import { useFsUi } from "./FsUiContext";
import { useWallet } from "@/lib/use-wallet";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useStoryVote } from "@/lib/use-story-vote";
import { voteActionState } from "@/lib/story-vote-action";
import { QuorumMeter } from "./VotingArena";
import { renderInline } from "@/lib/inline-md";
import { Megaphone } from "lucide-react";
import { shareRally } from "@/lib/rally-share";

export function PendingProposal({
  proposal,
  storyId,
  storyTitle,
  closesAt,
  closed,
  peeking,
  sharePct,
  totalStake = 0,
  stakerCount = 0,
  voterCount = 0,
  leader = false,
  tiedLeader = false,
}: {
  proposal: Proposal;
  storyId: string;
  storyTitle: string;
  closesAt?: string;
  closed?: boolean;
  peeking?: boolean;
  sharePct?: number;
  totalStake?: number;
  stakerCount?: number;
  voterCount?: number;
  leader?: boolean;
  tiedLeader?: boolean;
}) {
  const serverPct = sharePct ?? proposal.votePct;
  const voteState = useStoryVote(storyId);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const voted = voteState.branchId === proposal.id;
  const { alreadyVoted, expired } = voteActionState(voted, closesAt ?? null, now);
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

  const rally = () => void shareRally({ storyId, storyTitle, branch: proposal, viewerHandle: user?.handle, closesAt, voterCount });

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
    toast("Stake placed", { description: "Rally votes to protect your stake.", action: { label: "Rally votes", onClick: rally } });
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
  const trending = leader;

  return (
    <div
      className={cn(
        "p-5 rounded-2xl space-y-3 transition-all [&>*]:transition-opacity [&>*]:duration-150 [&>*]:ease-out",
        peeking && "[&>*]:opacity-0 pointer-events-none",
        trending ? "border border-accent/40 bg-accent/10 shadow-sm" : "border border-border/80 bg-card shadow-sm",
        closed && "opacity-60",
      )}
    >
      {(leader || tiedLeader) && <span className="inline-flex rounded-full bg-accent/15 px-2.5 py-1 text-[10px] font-semibold text-accent-foreground">{leader ? "Leading branch" : "Tied for the lead"}</span>}
      <p
        className="text-[17px] font-book text-pretty leading-[1.6] text-foreground"
      >
        {renderInline(proposal.text)}
      </p>

      <div className={cn("space-y-2", pulse && "motion-safe:animate-pulse")}>
        <QuorumMeter votes={voterCount} />
        <div className="flex justify-between gap-2 text-[11px] text-foreground/75 tabular-nums">
          <span>{voterCount >= CANON_QUORUM ? `${voterCount} votes · quorum met` : `${voterCount}/${CANON_QUORUM} votes · ${CANON_QUORUM - voterCount} more for quorum`}</span>
          <span>{pct}% of votes</span>
        </div>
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
          <span className="text-[10px] text-foreground/65 truncate">
            <AuthorLink handle={proposal.author} />
          </span>
          <ReportButton targetType="branch" targetId={proposal.id} className="-mx-1" />
          {closed && <span className="text-[10px] text-foreground/40 lowercase">closed</span>}
          {totalStake > 0 && (
            <span className="text-[10px] text-foreground/65 lowercase tabular-nums">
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
          {!closed && <Button size="sm" variant={alreadyVoted ? "secondary" : "default"}
            disabled={voteState.pending}
            onClick={() => voteState.vote(proposal.id)}
            aria-label={alreadyVoted ? "Remove vote for this branch" : "Vote for this branch"}
            aria-pressed={alreadyVoted}
            title={alreadyVoted ? "Tap to remove your vote" : "One free vote per round"}
            className="h-8 px-3 text-[11px]">
            {alreadyVoted ? "✓ voted" : expired ? "vote" : voteState.branchId ? "switch vote" : "vote"}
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
          {!closed && <Button size="sm" variant="ghost" onClick={rally}
            aria-label="Rally friends to vote for this branch"
            title="Invite friends to vote for this branch"
            className="h-8 gap-1 px-2.5 text-[11px] text-foreground/75 ring-1 ring-foreground/15 hover:bg-foreground/5 hover:text-foreground">
            <Megaphone className="size-3.5" /> rally
          </Button>}

        </div>
      </div>
    </div>
  );
}
