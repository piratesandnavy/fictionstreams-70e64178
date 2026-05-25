import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { TopBar } from "@/components/fs/TopBar";
import { ContributorsRail } from "@/components/fs/ContributorsRail";
import { CanonicalBranch } from "@/components/fs/CanonicalBranch";
import { PendingProposal } from "@/components/fs/PendingProposal";
import { Composer } from "@/components/fs/Composer";
import { canonical, proposals as initialProposals, type Proposal } from "@/lib/mock-story";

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
  const [proposals, setProposals] = useState<Proposal[]>(initialProposals);
  const parent = canonical[canonical.length - 1];

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-accent/20">
      <h1 className="sr-only">fictionstreams</h1>
      <TopBar />

      <main className="max-w-[480px] mx-auto px-6 pt-8 pb-48 space-y-12">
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
              <span className="text-[10px] text-accent lowercase">
                closes in 04:12:09
              </span>
            </div>

            {proposals.map((p) => (
              <PendingProposal key={p.id} proposal={p} />
            ))}
          </section>
        </div>
      </main>

      <Composer
        parentText={parent.text}
        onSubmit={(p) => setProposals((prev) => [p, ...prev])}
      />
    </div>
  );
}
