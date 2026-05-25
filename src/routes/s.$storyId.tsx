import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { TopBar } from "@/components/fs/TopBar";
import { ContributorsRail } from "@/components/fs/ContributorsRail";
import { CanonicalBranch } from "@/components/fs/CanonicalBranch";
import { PendingProposal } from "@/components/fs/PendingProposal";
import { Composer } from "@/components/fs/Composer";
import { SeasonUpcoming } from "@/components/fs/SeasonUpcoming";
import { getStory } from "@/lib/mock-stories";
import { proposalPool, type Branch, type Proposal } from "@/lib/mock-story";
import { X } from "lucide-react";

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
  const [activeSeasonId, setActiveSeasonId] = useState("s01");
  const [canonical, setCanonical] = useState<Branch[]>(story.canonical ?? []);
  const [proposals, setProposals] = useState<Proposal[]>(story.proposals ?? []);
  const [countdown, setCountdown] = useState("04:12:09");
  const [poolIdx, setPoolIdx] = useState(0);

  const parent = canonical[canonical.length - 1];
  const hasContent = canonical.length > 0;
  const isUpcoming = activeSeasonId !== "s01";
  const beatTag = beat ? `#${beat}` : undefined;

  const filteredProposals = useMemo(
    () => (beatTag ? proposals.filter((p) => p.beat === beatTag) : proposals),
    [proposals, beatTag],
  );

  const closeRound = () => {
    if (proposals.length === 0) return;
    const sorted = [...proposals].sort((a, b) => b.votePct - a.votePct);
    const winner = sorted[0];
    const losers = sorted.slice(1);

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

    const next: Proposal[] = [];
    for (let i = 0; i < 3; i++) {
      const p = proposalPool[(poolIdx + i) % proposalPool.length];
      next.push({ ...p, id: `${p.id}-${Date.now()}-${i}`, votePct: p.votePct });
    }
    setProposals(next);
    setPoolIdx((i) => i + 3);
    setCountdown("03:59:00");
  };

  if (!hasContent && !isUpcoming) {
    // story has no canonical content yet — treat as upcoming-like teaser
    return (
      <div className="min-h-screen bg-background text-foreground selection:bg-accent/20">
        <TopBar storyId={story.id} activeSeasonId={activeSeasonId} onSeasonChange={setActiveSeasonId} />
        <main className="max-w-[480px] mx-auto px-6 pt-8 pb-32">
          <header className="space-y-3">
            <span className="text-[10px] text-foreground/40 lowercase border border-dashed border-foreground/20 rounded-full px-1.5 py-px inline-block">
              {story.status}
            </span>
            <h2 className="font-serif text-4xl lowercase leading-tight">{story.title}</h2>
            <p className="font-serif text-base text-foreground/60 leading-relaxed">{story.tagline}</p>
            <p className="font-serif text-sm text-foreground/55 italic mt-4 leading-relaxed">"{story.currentBeat}"</p>
            <div className="text-[12px] text-foreground/45 lowercase pt-6">
              this story isn't open for live contributions in the prototype.
            </div>
          </header>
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
        onAdvanceTime={isUpcoming ? undefined : closeRound}
        readHref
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

      <main className="max-w-[480px] mx-auto px-6 pt-8 pb-48 space-y-12">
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

              <section className="space-y-4 pt-8 border-t border-foreground/5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] tracking-widest text-foreground/30 uppercase">
                    pending branches
                  </span>
                  <span className="text-[10px] text-accent lowercase tabular-nums">
                    closes in {countdown}
                  </span>
                </div>

                {filteredProposals.length === 0 ? (
                  <div className="py-10 text-center text-[12px] text-foreground/40 lowercase">
                    {beatTag ? `no ${beatTag} proposals right now.` : "voting closed. new round opens in 03:59."}
                  </div>
                ) : (
                  filteredProposals.map((p) => (
                    <PendingProposal key={p.id} proposal={p} closesIn={countdown} />
                  ))
                )}
              </section>
            </div>
          </>
        )}
      </main>

      {!isUpcoming && parent && (
        <Composer
          parentText={parent.text}
          onSubmit={(p) => setProposals((prev) => [p, ...prev])}
        />
      )}
    </div>
  );
}
