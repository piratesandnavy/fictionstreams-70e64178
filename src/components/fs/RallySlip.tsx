import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Megaphone } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { QuorumMeter } from "./VotingArena";
import { useFsUi } from "./FsUiContext";
import { useStoryVote } from "@/lib/use-story-vote";
import { getProposalTalliesFn } from "@/lib/story.functions";
import { CANON_QUORUM } from "@/lib/quorum";
import { RALLY_INTENT_KEY, rallyIntentMatches, rallyTimeLeft, rallyVotesNeeded } from "@/lib/rally";
import { shareRally } from "@/lib/rally-share";
import { renderInline } from "@/lib/inline-md";
import type { Proposal } from "@/lib/mock-story";

function readIntent(): unknown {
  try { return JSON.parse(window.localStorage.getItem(RALLY_INTENT_KEY) ?? "null"); } catch { return null; }
}
function clearIntent() {
  try { window.localStorage.removeItem(RALLY_INTENT_KEY); } catch { /* storage blocked */ }
}

/** What a friend sees when they open a rally link: the twist, why it matters, and one free vote. */
export function RallySlip({ storyId, storyTitle, proposal, previousText, inviter, closesAt, onClose, onReadFromStart }: {
  storyId: string;
  storyTitle: string;
  proposal: Proposal;
  previousText?: string;
  inviter?: string;
  closesAt?: string;
  onClose: () => void;
  onReadFromStart: () => void;
}) {
  const { user, openSignIn, signInOpen } = useFsUi();
  const voteState = useStoryVote(storyId);
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const { data: tallies } = useQuery({
    queryKey: ["proposalTallies", storyId],
    queryFn: () => getProposalTalliesFn({ data: { storyId } }),
    refetchInterval: 10_000,
    staleTime: 5_000,
  });
  const voterCount = tallies?.find((t) => t.branchId === proposal.id)?.voterCount ?? 0;
  const needed = rallyVotesNeeded(voterCount);
  const timeLeft = now > 0 ? rallyTimeLeft(closesAt, now) : null;
  const backed = voteState.branchId === proposal.id;
  const author = proposal.author.startsWith("@") ? proposal.author : `@${proposal.author}`;
  const { back, pending, branchId: votedBranch } = voteState;

  // A vote tapped while signed out finishes by itself once sign-in completes.
  useEffect(() => {
    if (!user || pending) return;
    if (!rallyIntentMatches(readIntent(), storyId, proposal.id, Date.now())) return;
    clearIntent();
    if (votedBranch !== proposal.id) back(proposal.id);
  }, [user, pending, votedBranch, storyId, proposal.id, back]);

  const vote = () => {
    if (!user) {
      try { window.localStorage.setItem(RALLY_INTENT_KEY, JSON.stringify({ storyId, branchId: proposal.id, at: Date.now() })); } catch { /* storage blocked */ }
      openSignIn();
      return;
    }
    back(proposal.id);
  };

  return (
    <Dialog open={!signInOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent data-testid="rally-slip" className="max-h-[92dvh] max-w-md gap-0 overflow-y-auto rounded-2xl p-0 font-sans">
        <div className="bg-foreground px-5 py-4 text-background">
          <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-background/70">
            <Megaphone className="size-3.5" /> Rally
          </p>
          <DialogTitle className="mt-2 font-serif text-2xl font-normal leading-tight text-background">
            {inviter ? `@${inviter} wants your vote` : "Your vote can decide this story"}
          </DialogTitle>
          <DialogDescription className="mt-1 text-[13px] text-background/75">
            One twist is competing to become the next drop of <span className="italic">{storyTitle}</span>.
          </DialogDescription>
        </div>

        <div className="space-y-4 px-5 py-5">
          {previousText && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-foreground/50">The story so far</p>
              <p className="mt-1.5 line-clamp-3 font-book text-[15px] leading-[1.55] text-foreground/65">{renderInline(previousText)}</p>
            </div>
          )}
          <div className="rounded-2xl border border-accent/40 bg-accent/10 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-foreground">The proposed twist · by {author}</p>
            <p className="mt-2 font-book text-[18px] leading-[1.55] text-pretty text-foreground">{renderInline(proposal.text)}</p>
            <div className="mt-4 space-y-2">
              <QuorumMeter votes={voterCount} />
              <p className="flex justify-between gap-2 text-[12px] tabular-nums text-foreground/75">
                <span data-testid="rally-count">{needed > 0 ? `${voterCount}/${CANON_QUORUM} votes · ${needed} more needed` : `${voterCount} votes · enough to win`}</span>
                {timeLeft && <span>{timeLeft} left</span>}
              </p>
            </div>
          </div>

          {backed ? (
            <div role="status" className="space-y-3 text-center">
              <p className="font-serif text-xl text-foreground">You backed {author}!</p>
              <p className="text-[13px] text-foreground/70">{timeLeft ? `Voting closes in ${timeLeft}.` : "The round closes once the votes are in."}</p>
              <Button className="h-11 w-full" onClick={() => void shareRally({ storyId, storyTitle, branch: proposal, viewerHandle: user?.handle, closesAt, voterCount })}>
                <Megaphone /> Rally more votes
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <Button data-testid="rally-vote" className="h-12 w-full text-[15px]" disabled={pending} onClick={vote}>
                Vote for {author}'s twist
              </Button>
              <p className="text-center text-[12px] text-foreground/60">Free · one tap · {user ? "you can change it until the round ends" : "takes a moment to sign in"}</p>
            </div>
          )}

          <div className="flex items-center justify-center gap-5 pt-1 text-[13px]">
            <button type="button" className="min-h-11 text-foreground/70 underline-offset-4 hover:text-foreground hover:underline" onClick={onReadFromStart}>Read from the start</button>
            <button type="button" className="min-h-11 text-foreground/70 underline-offset-4 hover:text-foreground hover:underline" onClick={onClose}>See all the branches</button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
