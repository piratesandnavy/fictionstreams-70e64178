import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { TopBar } from "@/components/fs/TopBar";
import { ContributorsRail } from "@/components/fs/ContributorsRail";
import { CanonicalBranch } from "@/components/fs/CanonicalBranch";
import { PendingProposal } from "@/components/fs/PendingProposal";
import { Composer } from "@/components/fs/Composer";
import { SeasonUpcoming } from "@/components/fs/SeasonUpcoming";
import { IntroOverlay } from "@/components/fs/IntroOverlay";
import { AuthorSheet } from "@/components/fs/AuthorSheet";
import { WalletDrawer } from "@/components/fs/WalletDrawer";
import { FsUiProvider } from "@/components/fs/FsUiContext";
import {
  canonical as initialCanonical,
  proposals as initialProposals,
  proposalPool,
  type Branch,
  type Proposal,
} from "@/lib/mock-story";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "fictionstreams — write the story together" },
      {
        name: "description",
        content:
          "a collaborative micro-fiction stream. propose the next 280 characters, vote on what becomes canon, and shape the season together.",
      },
      { property: "og:title", content: "fictionstreams — write the story together" },
      {
        property: "og:description",
        content:
          "collaborative micro-fiction. propose the next beat in 280 characters. vote on what becomes canon.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <FsUiProvider>
      <IndexInner />
    </FsUiProvider>
  );
}

function IndexInner() {
  const [activeSeasonId, setActiveSeasonId] = useState("s01");
  const [canonical, setCanonical] = useState<Branch[]>(initialCanonical);
  const [proposals, setProposals] = useState<Proposal[]>(initialProposals);
  const [countdown, setCountdown] = useState("04:12:09");
  const [poolIdx, setPoolIdx] = useState(0);

  const parent = canonical[canonical.length - 1];

  const closeRound = () => {
    if (proposals.length === 0) return;
    // winner = highest votePct
    const sorted = [...proposals].sort((a, b) => b.votePct - a.votePct);
    const winner = sorted[0];
    const losers = sorted.slice(1);

    const newBranch: Branch = {
      id: `c-${Date.now()}`,
      text: winner.text,
      author: winner.author,
      stakes: `${(winner.votePct * 0.1).toFixed(1)}k`,
      weight: "low",
      alternates: losers.map((l) => ({
        id: `${l.id}-alt`,
        text: l.text,
        author: l.author,
        votePct: l.votePct,
      })),
    };

    setCanonical((prev) => [...prev, newBranch]);

    // reseed with 2-3 fresh proposals from pool
    const next: Proposal[] = [];
    for (let i = 0; i < 3; i++) {
      const p = proposalPool[(poolIdx + i) % proposalPool.length];
      next.push({ ...p, id: `${p.id}-${Date.now()}-${i}`, votePct: p.votePct });
    }
    setProposals(next);
    setPoolIdx((i) => i + 3);
    setCountdown("03:59:00");
  };

  const isUpcoming = activeSeasonId !== "s01";

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-accent/20">
      <h1 className="sr-only">fictionstreams</h1>
      <TopBar
        activeSeasonId={activeSeasonId}
        onSeasonChange={setActiveSeasonId}
        onAdvanceTime={isUpcoming ? undefined : closeRound}
      />

      <main className="max-w-[480px] mx-auto px-6 pt-8 pb-48 space-y-12">
        {isUpcoming ? (
          <SeasonUpcoming seasonId={activeSeasonId} />
        ) : (
          <>
            <ContributorsRail />

            <div className="space-y-14">
              {canonical.map((b) => (
                <CanonicalBranch key={b.id} branch={b} />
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

                {proposals.map((p) => (
                  <PendingProposal key={p.id} proposal={p} closesIn={countdown} />
                ))}
              </section>
            </div>
          </>
        )}
      </main>

      {!isUpcoming && (
        <Composer
          parentText={parent.text}
          onSubmit={(p) => setProposals((prev) => [p, ...prev])}
        />
      )}

      <AuthorSheet />
      <WalletDrawer />
      <IntroOverlay />
    </div>
  );
}
