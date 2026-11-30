import { bestVoterCount } from "@/lib/quorum";
import { CollaboratorsButton } from "@/components/fs/CollaboratorsSheet";
import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { queryOptions, useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { TopBar } from "@/components/fs/TopBar";
import { ContributorsRail } from "@/components/fs/ContributorsRail";
import { DesktopShell, RailSection } from "@/components/fs/DesktopShell";
import { CanonicalBranch } from "@/components/fs/CanonicalBranch";
import { PendingProposal } from "@/components/fs/PendingProposal";
import { PendingBranchesCarousel } from "@/components/fs/PendingBranchesCarousel";
import { ComposerDialog } from "@/components/fs/ComposerDialog";
import { SeasonUpcoming } from "@/components/fs/SeasonUpcoming";
import { StoryHeader } from "@/components/fs/StoryHeader";
import { CountdownPill } from "@/components/fs/CountdownPill";
import { AuthorTools } from "@/components/fs/AuthorTools";
import { YourPosition } from "@/components/fs/YourPosition";
import { useFsUi } from "@/components/fs/FsUiContext";
import { useLocalState } from "@/lib/use-local-state";
import { useRealtimeStory } from "@/lib/use-realtime-story";
import { useWallet } from "@/lib/use-wallet";
import { getStoryFn, archiveStoryFn } from "@/lib/stories.functions";
import { proposeBranchFn, markCanonFn, getProposalTalliesFn, getCloseVoteTallyFn, castCloseVoteFn } from "@/lib/story.functions";
import type { Proposal } from "@/lib/mock-story";
import { X, Plus } from "lucide-react";
import { SoftDissolve } from "@/components/fs/SoftDissolve";
import { toast } from "sonner";
import { useReaderState } from "@/lib/use-reader-state";
import { useRecordStoryRead } from "@/lib/use-record-story-read";
import { useBeatSelection } from "@/lib/use-beat-selection";
import { BeatSelectionBar, type Selection } from "@/components/fs/BeatSelectionBar";
import { useVisuals } from "@/components/fs/VisualFrame";

const storyQuery = (id: string) =>
  queryOptions({
    queryKey: ["story", id],
    queryFn: () => getStoryFn({ data: { id } }),
    refetchInterval: 15_000,
  });

const talliesQuery = (id: string) =>
  queryOptions({
    queryKey: ["proposalTallies", id],
    queryFn: () => getProposalTalliesFn({ data: { storyId: id } }),
    refetchInterval: 10_000,
    staleTime: 5_000,
  });

const closeVoteQuery = (id: string) =>
  queryOptions({
    queryKey: ["closeVoteTally", id],
    queryFn: () => getCloseVoteTallyFn({ data: { storyId: id } }),
    refetchInterval: 10_000,
    staleTime: 5_000,
  });

type StorySearch = { beat?: string };

export const Route = createFileRoute("/s/$storyId/")({
  validateSearch: (search: Record<string, unknown>): StorySearch => ({
    beat: typeof search.beat === "string" ? search.beat : undefined,
  }),
  loader: async ({ params, context }) => {
    const story = await context.queryClient.ensureQueryData(storyQuery(params.storyId));
    if (!story) throw notFound();
    return { story };
  },
  head: ({ params, loaderData }) => {
    const url = `https://fictionstreams.com/s/${params.storyId}`;
    const story = loaderData?.story;
    const title = story ? `${story.title} — fictionstreams` : "story — fictionstreams";
    const description = story
      ? `${story.synopsis ?? story.tagline} · A collaborative story on fictionstreams by ${story.author}. Vote on what becomes canon and join the next round.`
      : "A collaborative story on fictionstreams. Vote on what becomes canon and join the next round.";
    const meta: Array<Record<string, string>> = [
      { title },
      { name: "description", content: description.slice(0, 300) },
      { property: "og:title", content: story?.title ?? "fictionstreams story" },
      { property: "og:description", content: description.slice(0, 300) },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: url },
    ];
    if (story?.cover?.startsWith("https://")) {
      meta.push({ property: "og:image", content: story.cover });
      meta.push({ name: "twitter:image", content: story.cover });
    }
    return {
      meta,
      links: [{ rel: "canonical", href: url }],
      scripts: story
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "CreativeWork",
                name: story.title,
                description: story.synopsis ?? story.tagline,
                url,
                image: story.cover,
                author: { "@type": "Person", name: story.author },
              }),
            },
          ]
        : undefined,
    };
  },
  component: StoryRoute,
  errorComponent: ({ error }) => (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-6">
      <p className="font-serif text-2xl lowercase">couldn't load story.</p>
      <p className="mt-2 text-[12px] text-foreground/50">{error instanceof Error ? error.message : "unknown error"}</p>
    </div>
  ),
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
  const { storyId } = Route.useParams();
  const { beat } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { user, addNotification, openSignIn } = useFsUi();
  const qc = useQueryClient();
  const { stake: stakeLedger } = useWallet();

  useRealtimeStory(storyId);
  const { data: story } = useSuspenseQuery(storyQuery(storyId));
  if (!story) throw notFound();
  const isAuthor = !!user?.id && user.id === story.authorId;
  if (story.archived && !isAuthor) throw notFound();

  const { highlights, addHighlight, removeHighlight } = useReaderState(story.id);
  const { data: storyVisuals = [] } = useVisuals({ storyId: story.id });
  const [selection, setSelection] = useState<Selection | null>(null);
  const dropsRef = useRef<HTMLDivElement | null>(null);
  const canonDrops = story.canonical ?? [];
  useBeatSelection(canonDrops.length > 0, canonDrops, setSelection);
  useRecordStoryRead(
    storyId,
    !!user && canonDrops.length > 0,
    () => Array.from(dropsRef.current?.querySelectorAll("[data-bid]") ?? []),
    canonDrops.length,
  );
  const saveSelection = (note?: string) => {
    if (!selection) return;
    addHighlight({
      branchId: selection.branchId,
      selectedText: selection.text,
      startOffset: selection.startOffset,
      endOffset: selection.endOffset,
      ...(note ? { note } : {}),
    });
    window.getSelection()?.removeAllRanges();
    setSelection(null);
  };

  const propose = useServerFn(proposeBranchFn);
  const markCanon = useServerFn(markCanonFn);
  const archive = useServerFn(archiveStoryFn);
  const castCloseVote = useServerFn(castCloseVoteFn);
  
  const { data: closeVoteTally } = useQuery(closeVoteQuery(storyId));
  const closeVoteMut = useMutation({
    mutationFn: () => castCloseVote({ data: { storyId } }),
    onSuccess: (res) => {
      qc.setQueryData(["closeVoteTally", storyId], {
        roundKey: "",
        votes: res.votes,
        contributors: res.contributors,
      });
      qc.invalidateQueries({ queryKey: ["closeVoteTally", storyId] });
      if (res.settled) {
        qc.invalidateQueries({ queryKey: ["story", storyId] });
        qc.invalidateQueries({ queryKey: ["wallet"] });
        toast.success("round closed early by the group");
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const [hasVotedLocal, setHasVotedLocal] = useLocalState<string | null>(
    `fs_close_voted_${storyId}`,
    null,
  );
  const unarchiveMut = useMutation({
    mutationFn: () => archive({ data: { storyId, archived: false } }),
    onSuccess: () => {
      toast.success("story restored");
      qc.invalidateQueries({ queryKey: ["story", storyId] });
      qc.invalidateQueries({ queryKey: ["stories"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const proposeMut = useMutation({
    mutationFn: (input: { text: string; beat?: string; parentBranchId?: string }) =>
      propose({ data: { storyId, ...input } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["story", storyId] }),
  });
  const canonMut = useMutation({
    mutationFn: (winnerBranchId: string) =>
      markCanon({ data: { storyId, winnerBranchId } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["story", storyId] });
      qc.invalidateQueries({ queryKey: ["wallet"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const [activeSeasonId, setActiveSeasonId] = useState("s01");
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

  // Deep-link from reader's "jump to live round": #pending scrolls to the voting section.
  // Default landing: also scroll to voting on first mount so users land at the action.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash;
    if (hash && hash !== "#pending") return;
    if (beat) return; // beat filter implies user wants to read canonical context
    const smooth = hash === "#pending";
    const tries = [60, 200, 500];
    const timers = tries.map((d) =>
      setTimeout(() => {
        pendingRef.current?.scrollIntoView({
          behavior: smooth ? "smooth" : "auto",
          block: "start",
        });
      }, d),
    );
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const canonical = story.canonical ?? [];
  const proposals = story.proposals ?? [];
  const parent = canonical[canonical.length - 1];
  const hasContent = canonical.length > 0;
  const isUpcoming = activeSeasonId !== "s01";
  const beatTag = beat ? `#${beat}` : undefined;
  const isOwner = user?.handle === story.author;

  const { data: tallies } = useQuery(talliesQuery(storyId));
  const talliesByBranch = useMemo(() => {
    const m = new Map<string, { totalStake: number; stakerCount: number }>();
    for (const t of tallies ?? []) m.set(t.branchId, t);
    return m;
  }, [tallies]);
  const totalStakeAll = useMemo(
    () => (tallies ?? []).reduce((sum, t) => sum + t.totalStake, 0),
    [tallies],
  );

  const filteredProposals = useMemo(
    () => (beatTag ? proposals.filter((p) => p.beat === beatTag) : proposals),
    [proposals, beatTag],
  );

  const advanceRound = (forceWinnerId?: string) => {
    if (proposals.length === 0) return;
    // Pick winner by server-computed total stake when available, fall back to provided id, then first.
    let winner = forceWinnerId ? proposals.find((p) => p.id === forceWinnerId) : undefined;
    if (!winner) {
      const ranked = [...proposals].sort(
        (a, b) => (talliesByBranch.get(b.id)?.totalStake ?? 0) - (talliesByBranch.get(a.id)?.totalStake ?? 0),
      );
      winner = ranked[0];
    }
    if (!winner) return;
    canonMut.mutate(winner.id, {
      onSuccess: () => {
        addNotification({
          type: "round_settled",
          storyId: story.id,
          text: `round settled on *${story.title}*. *${winner!.author}*'s drop is canon.`,
        });
        setRoundClosed(false);
        qc.invalidateQueries({ queryKey: ["proposalTallies", storyId] });
      },
    });
  };

  const onProposalSubmit = (p: Proposal, stakeAmount: number) => {
    if (!user) return;
    proposeMut.mutate(
      { text: p.text, beat: p.beat, parentBranchId: parent?.id },
      {
        onSuccess: (res) => {
          if (stakeAmount > 0) {
            stakeLedger({ storyId: story.id, branchId: res.id, beatText: p.text, amount: stakeAmount });
            addNotification({
              type: "system",
              storyId: story.id,
              text: `staked ${stakeAmount} ★ on your own drop in *${story.title}*.`,
            });
          }
        },
        onError: (e: Error) => toast.error(e.message),
      },
    );
  };

  if (!hasContent && !isUpcoming) {
    return (
      <div className="min-h-screen bg-background text-foreground selection:bg-accent/20">
        <TopBar storyId={story.id} activeSeasonId={activeSeasonId} onSeasonChange={setActiveSeasonId} story={story} />
        <main className="max-w-[480px] mx-auto px-6 pt-8 pb-32">
          <StoryHeader story={story} />
          <p className="font-serif text-sm text-foreground/55 italic mt-8 leading-relaxed">"{story.currentBeat}"</p>
          <div className="text-[12px] text-foreground/45 lowercase pt-6">
            this story isn't open for live contributions yet.
          </div>
        </main>
      </div>
    );
  }

  return (
    <SoftDissolve className="min-h-screen bg-background text-foreground selection:bg-accent/20">
      <TopBar
        storyId={story.id}
        activeSeasonId={activeSeasonId}
        onSeasonChange={setActiveSeasonId}
        readHref
        story={story}
        closeVote={
          isUpcoming
            ? undefined
            : {
                votes: closeVoteTally?.votes ?? 0,
                contributors: closeVoteTally?.contributors ?? 0,
                voted: hasVotedLocal === (closeVoteTally?.roundKey ?? ""),
                pending: closeVoteMut.isPending,
                onVote: () => {
                  if (!user) {
                    openSignIn();
                    return;
                  }
                  setHasVotedLocal(closeVoteTally?.roundKey ?? "");
                  closeVoteMut.mutate();
                },
              }
        }
      />

      {story.archived && isAuthor && (
        <div className="max-w-[480px] mx-auto px-6 pt-3">
          <div className="flex items-center justify-between gap-3 rounded-xl bg-foreground/[0.04] ring-1 ring-foreground/10 px-3 py-2">
            <span className="text-[11px] lowercase text-foreground/60">
              archived — only you can see this story.
            </span>
            <button
              onClick={() => unarchiveMut.mutate()}
              disabled={unarchiveMut.isPending}
              className="text-[11px] lowercase text-accent hover:opacity-80 disabled:opacity-40"
            >
              unarchive
            </button>
          </div>
        </div>
      )}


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

      <DesktopShell
        railTopClassName="top-24"
        right={
          !isUpcoming ? (
            <div>
              <RailSection label="contributors">
                <ContributorsRail
                  participants={story.participants}
                  action={
                    isAuthor ? (
                      <CollaboratorsButton storyId={storyId} storyTitle={story.title} />
                    ) : undefined
                  }
                />
              </RailSection>
              {proposals.length > 0 && (
                <RailSection label="pending branches">
                  <div className="space-y-1">
                    {proposals.slice(0, 5).map((p) => {
                      const t = talliesByBranch.get(p.id);
                      const totalStake = t?.totalStake ?? 0;
                      const sharePct =
                        totalStakeAll > 0
                          ? Math.round((totalStake / totalStakeAll) * 100)
                          : Math.round(100 / Math.max(proposals.length, 1));
                      return (
                        <button
                          key={p.id}
                          onClick={() => pendingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                          className="w-full text-left p-2 rounded-lg hover:bg-foreground/[0.03] transition-colors"
                        >
                          <p className="font-serif text-[12px] leading-snug text-foreground/80 line-clamp-2">
                            {p.text}
                          </p>
                          <div className="flex items-center gap-2 mt-1 text-[10px] text-foreground/45 lowercase tabular-nums">
                            <span>{p.author}</span>
                            <span>·</span>
                            <span>{totalStake} ★</span>
                            <span>·</span>
                            <span>{sharePct}%</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    onClick={() => pendingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                    className="mt-3 w-full text-center text-[11px] lowercase text-foreground/55 hover:text-foreground"
                  >
                    jump to voting →
                  </button>
                </RailSection>
              )}
              <RailSection label="your position">
                <YourPosition
                  storyId={story.id}
                  footer={
                    !roundClosed && parent ? (
                      <button
                        onClick={() => setComposerOpen(true)}
                        className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-foreground/[0.04] ring-1 ring-foreground/10 text-[12px] lowercase text-foreground/70 hover:bg-foreground/[0.07] hover:ring-foreground/20 hover:text-foreground transition-colors"
                      >
                        <Plus className="size-3.5" />
                        propose a branch
                      </button>
                    ) : null
                  }
                />
              </RailSection>
            </div>
          ) : null
        }
        center={
          <main className="max-w-[480px] mx-auto px-6 pt-6 pb-16 space-y-12">
            {!isUpcoming && <StoryHeader story={story} onJumpLive={() => pendingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} />}

            {isUpcoming ? (
              <SeasonUpcoming seasonId={activeSeasonId} />
            ) : (
              <>
                <div className="lg:hidden">
                  <ContributorsRail
                    participants={story.participants}
                    action={
                      isAuthor ? (
                        <CollaboratorsButton storyId={storyId} storyTitle={story.title} />
                      ) : undefined
                    }
                  />
                </div>

                <div className="space-y-14" ref={dropsRef}>
                  {canonical.map((b) => (
                    <CanonicalBranch
                      key={b.id}
                      branch={b}
                      storyId={story.id}
                      dimmed={!!beatTag && b.beat !== beatTag}
                      highlights={highlights.filter((h) => h.branchId === b.id)}
                      onRemoveHighlight={removeHighlight}
                      visuals={storyVisuals.filter((v) => v.branchId === b.id)}
                    />
                  ))}


                  <section id="pending" ref={pendingRef} className="space-y-4 pt-8 border-t border-foreground/5 scroll-mt-24">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-[10px] tracking-widest text-foreground/30 uppercase font-normal">
                        pending branches
                      </h2>
                      {story.closesAt && !roundClosed && (story.proposals?.length ?? 0) > 0 && (
                        <CountdownPill
                          closesAt={story.closesAt}
                          variant="loud"
                          quorumVotes={bestVoterCount(Array.from(talliesByBranch.values()).map((t) => t.stakerCount))}
                        />
                      )}
                      {roundClosed && (
                        <span className="text-[10px] text-foreground/40 lowercase">closed by author</span>
                      )}
                    </div>

                    {!roundClosed && parent && (
                      <div className="hidden lg:block">
                        <button
                          onClick={() => setComposerOpen(true)}
                          className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-foreground/[0.04] ring-1 ring-foreground/10 text-[12px] lowercase text-foreground/70 hover:bg-foreground/[0.07] hover:ring-foreground/20 hover:text-foreground transition-colors"
                        >
                          <Plus className="size-3.5" />
                          propose a branch
                        </button>
                      </div>
                    )}


                    {pinnedBeat && (
                      <p className="text-[11px] text-foreground/45 lowercase italic">
                        next round pinned to {pinnedBeat}.
                      </p>
                    )}



                    {filteredProposals.length === 0 ? (
                      <div className="py-10 text-center text-[12px] text-foreground/40 lowercase">
                        {beatTag
                          ? `no ${beatTag} proposals right now.`
                          : roundClosed
                            ? "this round wrapped quietly. a new drop opens shortly."
                            : "no branches yet. be the first to continue the story."}
                      </div>
                    ) : (
                      <>
                        <div className="lg:hidden">
                          <PendingBranchesCarousel
                            proposals={filteredProposals}
                            storyId={story.id}
                            closesAt={story.closesAt}
                            closed={roundClosed}
                            talliesByBranch={talliesByBranch}
                            totalStakeAll={totalStakeAll}
                          />
                        </div>
                        <div className="hidden lg:grid gap-4 grid-cols-[repeat(auto-fit,minmax(260px,1fr))] items-start">
                          {filteredProposals.map((p) => {
                            const t = talliesByBranch.get(p.id);
                            const totalStake = t?.totalStake ?? 0;
                            const sharePct =
                              totalStakeAll > 0
                                ? Math.round((totalStake / totalStakeAll) * 100)
                                : Math.round(100 / Math.max(filteredProposals.length, 1));
                            return (
                              <PendingProposal
                                key={p.id}
                                proposal={p}
                                storyId={story.id}
                                closesAt={story.closesAt}
                                closed={roundClosed}
                                sharePct={sharePct}
                                totalStake={totalStake}
                                stakerCount={t?.stakerCount ?? 0}
                              />
                            );
                          })}
                        </div>
                      </>
                    )}

                    <div className="lg:hidden">
                      <YourPosition
                        storyId={story.id}
                        footer={
                          !roundClosed && parent ? (
                            <button
                              onClick={() => setComposerOpen(true)}
                              className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-foreground/[0.04] ring-1 ring-foreground/10 text-[12px] lowercase text-foreground/70 hover:bg-foreground/[0.07] hover:ring-foreground/20 hover:text-foreground transition-colors"
                            >
                              <Plus className="size-3.5" />
                              propose a branch
                            </button>
                          ) : null
                        }
                      />
                    </div>
                  </section>
                </div>
              </>
            )}
          </main>
        }
      />

      {!isUpcoming && parent && (
        <ComposerDialog
          open={composerOpen}
          onOpenChange={setComposerOpen}
          parentText={parent.text}
          lockedBeat={pinnedBeat}
          onSubmit={onProposalSubmit}
          storyId={story.id}
          cast={story.cast ?? []}
        />
      )}

      <AuthorTools
        visible={!!isOwner && !isUpcoming}
        closed={roundClosed}
        onCloseRound={() => setRoundClosed(true)}
        pinnedBeat={pinnedBeat}
        onPinBeat={setPinnedBeat}
        onMarkCanon={() => advanceRound()}
        storyId={story.id}
        storyTitle={story.title}
        storyTagline={story.tagline}
        currentCover={story.cover}
        archived={!!story.archived}
      />

      <BeatSelectionBar
        selection={selection}
        onHighlight={() => saveSelection()}
        onCopyLink={() => {
          if (!selection) return;
          const url = `${window.location.origin}/s/${story.id}/read?beat=${encodeURIComponent(selection.branchId)}`;
          navigator.clipboard.writeText(url).then(() => toast.success("link copied")).catch(() => toast.error("couldn't copy link"));
          setSelection(null);
        }}
        onAddNote={(note) => saveSelection(note)}
        onDismiss={() => {
          window.getSelection()?.removeAllRanges();
          setSelection(null);
        }}
      />
    </SoftDissolve>
  );
}
