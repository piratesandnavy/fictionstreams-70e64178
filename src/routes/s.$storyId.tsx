import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { TopBar } from "@/components/fs/TopBar";
import { ContributorsRail } from "@/components/fs/ContributorsRail";
import { CanonicalBranch } from "@/components/fs/CanonicalBranch";
import { PendingProposal } from "@/components/fs/PendingProposal";
import { ComposerDialog } from "@/components/fs/ComposerDialog";
import { SeasonUpcoming } from "@/components/fs/SeasonUpcoming";
import { StoryHeader } from "@/components/fs/StoryHeader";
import { CountdownPill } from "@/components/fs/CountdownPill";
import { AuthorTools } from "@/components/fs/AuthorTools";
import { YourPosition } from "@/components/fs/YourPosition";
import { useFsUi } from "@/components/fs/FsUiContext";
import { useLocalState } from "@/lib/use-local-state";
import { useWallet } from "@/lib/use-wallet";
import { getStory } from "@/lib/mock-stories";
import { proposalPool, type Branch, type Proposal } from "@/lib/mock-story";
import { X, Plus } from "lucide-react";


type StorySearch = { beat?: string };

export const Route = createFileRoute("/s/$storyId")({
  validateSearch: (search: Record<string, unknown>): StorySearch => ({
    beat: typeof search.beat === "string" ? search.beat : undefined,
  }),
  loader: ({ params }) => {
    const story = getStory(params.storyId);
    if (!story) throw notFound();
    return { story };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.story.title ?? "story"} — fictionstreams` },
      { name: "description", content: loaderData?.story.tagline ?? "" },
    ],
  }),
  component: StoryRoute,
  notFoundComponent: () => (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-6">
      <p className="font-serif text-2xl lowercase">story not found.</p>
      <Link to="/" className="mt-4 text-[12px] text-foreground/50 hover:text-foreground lowercase">
        back to discovery →
      </Link>
    </div>
  ),
});

function StoryRoute() {
  const { story } = Route.useLoaderData();
  const { beat } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { user, addNotification } = useFsUi();
  const { settleRound, stake: stakeLedger } = useWallet();
  const [activeSeasonId, setActiveSeasonId] = useState("s01");
  const [canonical, setCanonical] = useState<Branch[]>(story.canonical ?? []);

  const [proposals, setProposals] = useState<Proposal[]>(story.proposals ?? []);
  const [poolIdx, setPoolIdx] = useState(0);
  const [composerOpen, setComposerOpen] = useState(false);
  const [pinnedBeat, setPinnedBeat] = useLocalState<string | undefined>(
    `fs_pinned_${story.id}`,
    undefined,
  );
  const [roundClosed, setRoundClosed] = useLocalState<boolean>(
    `fs_closed_${story.id}`,
    false,
  );
  const pendingRef = useRef<HTMLDivElement | null>(null);

  const parent = canonical[canonical.length - 1];
  const hasContent = canonical.length > 0;
  const isUpcoming = activeSeasonId !== "s01";
  const beatTag = beat ? `#${beat}` : undefined;
  const isOwner = user?.handle === story.author;

  const filteredProposals = useMemo(
    () => (beatTag ? proposals.filter((p) => p.beat === beatTag) : proposals),
    [proposals, beatTag],
  );

  const advanceRound = (forceWinnerId?: string) => {
    if (proposals.length === 0) return;
    const sorted = [...proposals].sort((a, b) => b.votePct - a.votePct);
    const winner = forceWinnerId
      ? proposals.find((p) => p.id === forceWinnerId) ?? sorted[0]
      : sorted[0];
    const losers = sorted.filter((p) => p.id !== winner.id);

    const newBranch: Branch = {
      id: `c-${Date.now()}`,
      text: winner.text,
      author: winner.author,
      stakes: `${(winner.votePct * 0.1).toFixed(1)}k`,
      weight: "low",
      beat: winner.beat,
      reactions: { chills: 0, gasp: 0, perfect: 0, dark: 0 },
      alternates: losers.map((l) => ({
        id: `${l.id}-alt`,
        text: l.text,
        author: l.author,
        votePct: l.votePct,
      })),
    };

    setCanonical((prev) => [...prev, newBranch]);
    settleRound(story.id, winner.id);

    addNotification({
      type: "round_settled",
      storyId: story.id,
      text: `round settled on *${story.title}*. *${winner.author}*'s beat is canon.`,
    });
    if (user && user.handle === winner.author) {
      addNotification({
        type: "branch_won",
        storyId: story.id,
        text: `your branch won the round on *${story.title}*.`,
      });
    }

    const next: Proposal[] = [];
    for (let i = 0; i < 3; i++) {
      const p = proposalPool[(poolIdx + i) % proposalPool.length];
      next.push({ ...p, id: `${p.id}-${Date.now()}-${i}`, votePct: p.votePct });
    }
    setProposals(next);
    setPoolIdx((i) => i + 3);
    setRoundClosed(false);
  };


  const onProposalSubmit = (p: Proposal, stakeAmount: number) => {
    setProposals((prev) => [p, ...prev]);
    if (user && stakeAmount > 0) {
      stakeLedger({ storyId: story.id, branchId: p.id, beatText: p.text, amount: stakeAmount });
      addNotification({
        type: "stake_placed",
        storyId: story.id,
        text: `staked ${stakeAmount} ★ on your own beat in *${story.title}*.`,
      });
    }
  };

  if (!hasContent && !isUpcoming) {
    return (
      <div className="min-h-screen bg-background text-foreground selection:bg-accent/20">
        <TopBar storyId={story.id} activeSeasonId={activeSeasonId} onSeasonChange={setActiveSeasonId} story={story} />
        <main className="max-w-[480px] mx-auto px-6 pt-8 pb-32">
          <StoryHeader story={story} />
          <p className="font-serif text-sm text-foreground/55 italic mt-8 leading-relaxed">"{story.currentBeat}"</p>
          <div className="text-[12px] text-foreground/45 lowercase pt-6">
            this story isn't open for live contributions in the prototype.
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-accent/20">
      <TopBar
        storyId={story.id}
        activeSeasonId={activeSeasonId}
        onSeasonChange={setActiveSeasonId}
        onAdvanceTime={isUpcoming ? undefined : () => advanceRound()}
        readHref
        story={story}
      />


      {beatTag && (
        <div className="max-w-[480px] mx-auto px-6">
          <button
            onClick={() => navigate({ search: {} })}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] lowercase bg-accent/10 ring-1 ring-accent/30 text-foreground"
          >
            filtering: {beatTag}
            <X className="size-3" />
          </button>
        </div>
      )}

      <main className="max-w-[480px] mx-auto px-6 pt-6 pb-48 space-y-12">
        {!isUpcoming && <StoryHeader story={story} onJumpLive={() => pendingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} />}

        {isUpcoming ? (
          <SeasonUpcoming seasonId={activeSeasonId} />
        ) : (
          <>
            <ContributorsRail />

            <div className="space-y-14">
              {canonical.map((b) => (
                <CanonicalBranch
                  key={b.id}
                  branch={b}
                  storyId={story.id}
                  dimmed={!!beatTag && b.beat !== beatTag}
                />
              ))}

              <section id="pending" ref={pendingRef} className="space-y-4 pt-8 border-t border-foreground/5 scroll-mt-24">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] tracking-widest text-foreground/30 uppercase">
                    pending branches
                  </span>
                  {story.closesAt && !roundClosed && (
                    <CountdownPill closesAt={story.closesAt} variant="loud" />
                  )}
                  {roundClosed && (
                    <span className="text-[10px] text-foreground/40 lowercase">closed by author</span>
                  )}
                </div>

                <YourPosition storyId={story.id} />



                {pinnedBeat && (
                  <p className="text-[11px] text-foreground/45 lowercase italic">
                    next round pinned to {pinnedBeat}.
                  </p>
                )}

                {filteredProposals.length === 0 ? (
                  <div className="py-10 text-center text-[12px] text-foreground/40 lowercase">
                    {beatTag ? `no ${beatTag} proposals right now.` : "voting closed. new round opens shortly."}
                  </div>
                ) : (
                  filteredProposals.map((p) => (
                    <PendingProposal
                      key={p.id}
                      proposal={p}
                      storyId={story.id}
                      closesAt={story.closesAt}
                      closed={roundClosed}
                    />
                  ))

                )}

                {!roundClosed && parent && (
                  <button
                    onClick={() => setComposerOpen(true)}
                    className="w-full flex items-center justify-center gap-1.5 px-4 py-3 mt-3 rounded-2xl ring-1 ring-dashed ring-foreground/15 text-[12px] lowercase text-foreground/55 hover:ring-foreground/40 hover:text-foreground transition-colors"
                  >
                    <Plus className="size-3.5" />
                    propose a branch
                  </button>
                )}
              </section>
            </div>
          </>
        )}
      </main>

      {!isUpcoming && parent && (
        <ComposerDialog
          open={composerOpen}
          onOpenChange={setComposerOpen}
          parentText={parent.text}
          lockedBeat={pinnedBeat}
          onSubmit={onProposalSubmit}
        />
      )}

      <AuthorTools
        visible={!!isOwner && !isUpcoming}
        closed={roundClosed}
        onCloseRound={() => setRoundClosed(true)}
        pinnedBeat={pinnedBeat}
        onPinBeat={setPinnedBeat}
        onMarkCanon={() => advanceRound()}
      />
    </div>
  );
}
