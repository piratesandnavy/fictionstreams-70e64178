import { useEffect, useRef, useState } from "react";
import { PendingProposal } from "@/components/fs/PendingProposal";
import { arenaStanding } from "@/lib/voting-arena";
import { cn } from "@/lib/utils";
import type { Proposal } from "@/lib/mock-story";

type Tally = { totalStake: number; stakerCount: number; voterCount: number };

interface Props {
  compareTarget?: { branchId: string; revision: number } | null;
  proposals: Proposal[];
  storyId: string;
  storyTitle: string;
  closesAt?: string;
  closed: boolean;
  talliesByBranch: Map<string, Tally>;
  totalStakeAll: number;
}

export function PendingBranchesCarousel({
  proposals,
  compareTarget,
  storyId,
  storyTitle,
  closesAt,
  closed,
  talliesByBranch,
}: Props) {
  const handledCompare = useRef<Props["compareTarget"]>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [active, setActive] = useState(0);
  const [stacked, setStacked] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || proposals.length <= 1) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) {
          const idx = slideRefs.current.indexOf(visible.target as HTMLDivElement);
          if (idx >= 0) setActive(idx);
        }
      },
      { root: track, threshold: [0.5, 0.75, 1] },
    );
    slideRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [proposals.length]);

  const scrollTo = (idx: number) => {
    slideRefs.current[idx]?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  };

  useEffect(() => {
    if (!compareTarget || handledCompare.current === compareTarget) return;
    const index = proposals.findIndex(p => p.id === compareTarget.branchId);
    if (index < 0) return;
    handledCompare.current = compareTarget;
    setActive(index);
    slideRefs.current[index]?.scrollIntoView({ behavior: "instant", inline: "center", block: "nearest" });
  }, [compareTarget, proposals]);

  const standing = arenaStanding(proposals.map(p => ({ branchId: p.id, voterCount: talliesByBranch.get(p.id)?.voterCount ?? 0 })));
  const totalVotes = [...talliesByBranch.values()].reduce((sum, t) => sum + t.voterCount, 0);

  return (
    <div role="region" aria-roledescription="carousel" aria-label="pending branches">
      {proposals.length > 1 && !stacked && (
        <div className="flex items-center justify-between gap-3 pb-3">
          <span className="text-[11px] text-muted-foreground tabular-nums">
            Branch {active + 1} of {proposals.length} · swipe to compare →
          </span>
          <div className="flex items-center gap-1.5">
          {proposals.map((p, i) => (
            <button
              key={p.id}
              onClick={() => scrollTo(i)}
              aria-label={`go to branch ${i + 1}`}
              aria-current={i === active}
              className={`h-1.5 rounded-full transition-all ${
                i === active ? "w-5 bg-foreground/70" : "w-1.5 bg-foreground/20"
              }`}
            />
          ))}
          </div>
        </div>
      )}

      <div
        ref={trackRef}
        className={cn(
          stacked
            ? "flex flex-col gap-4"
            : cn(
                "flex overflow-x-auto snap-x snap-mandatory scroll-smooth gap-3 no-scrollbar",
              ),
        )}
      >
        {proposals.map((p, i) => {
          const t = talliesByBranch.get(p.id);
          const totalStake = t?.totalStake ?? 0;
          const sharePct =
            totalVotes > 0
              ? Math.round(((t?.voterCount ?? 0) / totalVotes) * 100)
              : 0;
          return (
            <div
              key={p.id}
              ref={(el) => {
                slideRefs.current[i] = el;
              }}
              role="group"
              aria-roledescription="slide"
              aria-label={`branch ${i + 1} of ${proposals.length}`}
              className={cn(
                stacked
                  ? "w-full"
                  : proposals.length > 1
                    ? "snap-center shrink-0 basis-[88%] min-w-0"
                    : "w-full",
              )}
            >
              <PendingProposal
                proposal={p}
                storyId={storyId}
                storyTitle={storyTitle}
                closesAt={closesAt}
                closed={closed}
                peeking={!stacked && proposals.length > 1 && i !== active}
                sharePct={sharePct}
                totalStake={totalStake}
                stakerCount={t?.stakerCount ?? 0}
                voterCount={t?.voterCount ?? 0}
                leader={standing.leaderId === p.id}
                tiedLeader={standing.tied && standing.best > 0 && t?.voterCount === standing.best}
              />
            </div>
          );
        })}
      </div>

      {proposals.length > 1 && (
        <div className="flex justify-center pt-4">
          <button
            type="button"
            onClick={() => setStacked((s) => !s)}
            className="text-sm text-muted-foreground hover:text-foreground underline-offset-4 hover:underline transition-colors"
          >
            {stacked
              ? "show as carousel"
              : `show all ${proposals.length} branches`}
          </button>
        </div>
      )}
    </div>
  );
}
