import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { PendingProposal } from "@/components/fs/PendingProposal";
import type { Proposal } from "@/lib/mock-story";

type Tally = { totalStake: number; stakerCount: number };

interface Props {
  proposals: Proposal[];
  storyId: string;
  closesAt?: string;
  closed: boolean;
  talliesByBranch: Map<string, Tally>;
  totalStakeAll: number;
  onPropose?: () => void;
}

export function PendingBranchesCarousel({
  proposals,
  storyId,
  closesAt,
  closed,
  talliesByBranch,
  totalStakeAll,
  onPropose,
}: Props) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [active, setActive] = useState(0);

  const slideCount = proposals.length + (onPropose ? 1 : 0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || slideCount <= 1) return;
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
  }, [slideCount]);

  const scrollTo = (idx: number) => {
    slideRefs.current[idx]?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  };

  const setSlideRef = (i: number) => (el: HTMLDivElement | null) => {
    slideRefs.current[i] = el;
  };

  return (
    <div role="region" aria-roledescription="carousel" aria-label="pending branches">
      {slideCount > 1 && (
        <div className="flex items-center justify-center gap-1.5 pb-3">
          {Array.from({ length: slideCount }).map((_, i) => (
            <button
              key={i}
              onClick={() => scrollTo(i)}
              aria-label={`go to slide ${i + 1}`}
              aria-current={i === active}
              className={`h-1.5 rounded-full transition-all ${
                i === active ? "w-5 bg-foreground/70" : "w-1.5 bg-foreground/20"
              }`}
            />
          ))}
        </div>
      )}

      <div
        ref={trackRef}
        className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth gap-4 no-scrollbar"
      >
        {proposals.map((p, i) => {
          const t = talliesByBranch.get(p.id);
          const totalStake = t?.totalStake ?? 0;
          const sharePct =
            totalStakeAll > 0
              ? Math.round((totalStake / totalStakeAll) * 100)
              : Math.round(100 / Math.max(proposals.length, 1));
          return (
            <div
              key={p.id}
              ref={setSlideRef(i)}
              role="group"
              aria-roledescription="slide"
              aria-label={`branch ${i + 1} of ${slideCount}`}
              className="snap-center shrink-0 basis-full w-full"
            >
              <PendingProposal
                proposal={p}
                storyId={storyId}
                closesAt={closesAt}
                closed={closed}
                sharePct={sharePct}
                totalStake={totalStake}
                stakerCount={t?.stakerCount ?? 0}
              />
            </div>
          );
        })}

        {onPropose && (
          <div
            ref={setSlideRef(proposals.length)}
            role="group"
            aria-roledescription="slide"
            aria-label={`propose · slide ${slideCount} of ${slideCount}`}
            className="snap-center shrink-0 basis-full w-full"
          >
            <button
              onClick={onPropose}
              className="w-full h-full min-h-[180px] flex flex-col items-center justify-center gap-2 px-4 py-8 rounded-2xl ring-1 ring-dashed ring-foreground/15 text-[12px] lowercase text-foreground/55 hover:ring-foreground/40 hover:text-foreground transition-colors"
            >
              <Plus className="size-5" />
              propose a branch
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
