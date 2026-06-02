import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { getStory } from "@/lib/mock-stories";
import type { Branch } from "@/lib/mock-story";
import { ChevronLeft, ArrowDown, ArrowUp, BookmarkCheck, X } from "lucide-react";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useShortcuts } from "@/lib/use-shortcuts";
import { useBookmark } from "@/lib/use-bookmark";

export const Route = createFileRoute("/s/$storyId/read")({
  loader: ({ params }) => {
    const story = getStory(params.storyId);
    if (!story) throw notFound();
    return { story };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `read: ${loaderData?.story.title ?? "story"}` },
      { name: "description", content: loaderData?.story.tagline ?? "" },
    ],
  }),
  component: ReaderRoute,
});

function ReaderRoute() {
  const { story } = Route.useLoaderData();
  const navigate = useNavigate();
  const canonical = story.canonical ?? [];
  const isEnded = story.status === "ended";
  const { bookmark, setBookmark, clear } = useBookmark(story.id);

  const [revealed, setRevealed] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);
  const [showResume, setShowResume] = useState(false);
  const paragraphRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const branchRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const dividerRef = useRef<HTMLDivElement | null>(null);
  const articleRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 250);
    return () => clearTimeout(t);
  }, []);

  // group branches into paragraphs: a high-weight branch starts a new paragraph
  const paragraphs: Branch[][] = useMemo(() => {
    const out: Branch[][] = [];
    canonical.forEach((b: Branch) => {
      if (b.weight === "high" || out.length === 0) out.push([b]);
      else out[out.length - 1].push(b);
    });
    return out;
  }, [canonical]);

  const lastBranchId = canonical[canonical.length - 1]?.id;
  const bookmarkIndex = useMemo(() => {
    if (!bookmark) return -1;
    return canonical.findIndex((b: Branch) => b.id === bookmark.branchId);
  }, [bookmark, canonical]);

  // initial scroll: resume banner OR decision point
  useEffect(() => {
    if (!ready) return;
    const hasValidBookmark =
      bookmark && bookmarkIndex >= 0 && bookmark.branchId !== lastBranchId;
    if (hasValidBookmark) {
      setShowResume(true);
      // sit at top to show the banner
      window.scrollTo({ top: 0, behavior: "auto" });
    } else if (!isEnded && dividerRef.current) {
      dividerRef.current.scrollIntoView({ behavior: "auto", block: "center" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // intersection observer: bookmark whichever branch is currently centered
  useEffect(() => {
    if (!ready) return;
    const ids = Object.keys(branchRefs.current);
    if (ids.length === 0) return;

    let last = "";
    let timer: ReturnType<typeof setTimeout> | null = null;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (!visible) return;
        const id = (visible.target as HTMLElement).dataset.bid;
        if (!id || id === last) return;
        last = id;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => setBookmark(id), 400);
      },
      { rootMargin: "-30% 0px -60% 0px", threshold: 0 },
    );
    Object.values(branchRefs.current).forEach((el) => el && obs.observe(el));
    return () => {
      if (timer) clearTimeout(timer);
      obs.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, canonical.length]);

  const jumpTo = (idx: number) => {
    const clamped = Math.max(0, Math.min(paragraphs.length - 1, idx));
    setActiveChapter(clamped);
    paragraphRefs.current[clamped]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  useShortcuts(
    {
      j: () => jumpTo(activeChapter + 1),
      k: () => jumpTo(activeChapter - 1),
    },
    [activeChapter, paragraphs.length],
  );

  const scrollToTop = () => {
    articleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const scrollToDivider = () =>
    dividerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });

  const resumeAtBookmark = () => {
    if (!bookmark) return;
    const el = branchRefs.current[bookmark.branchId];
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    setShowResume(false);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 bg-background/85 backdrop-blur-sm">
        <div className="max-w-[640px] mx-auto px-6 py-3 flex items-center gap-3">
          <Link
            to="/s/$storyId"
            params={{ storyId: story.id }}
            className="p-1 -ml-1 rounded-full hover:bg-foreground/5 text-foreground/50 hover:text-foreground transition-colors"
          >
            <ChevronLeft className="size-4" />
          </Link>
          <span className="font-serif text-sm lowercase text-foreground/60 truncate">
            {story.title}
          </span>
          <span className="ml-auto text-[10px] text-foreground/35 lowercase tabular-nums">
            {canonical.length} beats
          </span>
        </div>
      </header>

      <main className="max-w-[640px] mx-auto px-8 py-8 pb-32">
        {showResume && bookmarkIndex >= 0 && (
          <div className="mb-8 rounded-xl ring-1 ring-foreground/10 bg-foreground/[0.02] p-4 flex items-center gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
            <BookmarkCheck className="size-4 text-accent shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-[12px] lowercase text-foreground/75">
                you left off at beat {bookmarkIndex + 1} of {canonical.length}.
              </p>
              <div className="flex items-center gap-3 mt-1.5 text-[11px] lowercase">
                <button
                  onClick={resumeAtBookmark}
                  className="text-foreground hover:text-accent font-medium"
                >
                  resume
                </button>
                <span className="text-foreground/20">·</span>
                <button
                  onClick={() => {
                    clear();
                    setShowResume(false);
                    scrollToTop();
                  }}
                  className="text-foreground/60 hover:text-foreground"
                >
                  start over
                </button>
                <span className="text-foreground/20">·</span>
                <button
                  onClick={() => {
                    setShowResume(false);
                    scrollToDivider();
                  }}
                  className="text-foreground/60 hover:text-foreground"
                >
                  jump to live
                </button>
              </div>
            </div>
            <button
              onClick={() => setShowResume(false)}
              className="p-1 rounded-full hover:bg-foreground/5 text-foreground/40 hover:text-foreground/80"
              aria-label="dismiss"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {!ready ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-4 w-3/4 bg-foreground/5 rounded" />
            <div className="h-4 w-full bg-foreground/5 rounded" />
            <div className="h-4 w-5/6 bg-foreground/5 rounded" />
            <div className="h-4 w-2/3 bg-foreground/5 rounded mt-8" />
            <div className="h-4 w-full bg-foreground/5 rounded" />
          </div>
        ) : (
          <article
            ref={articleRef}
            className="font-serif text-[19px] leading-[1.7] text-foreground/85 space-y-7"
          >
            {paragraphs.map((para, pIdx) => {
              const prevHigh = pIdx > 0 && paragraphs[pIdx - 1][0].weight === "high";
              const thisHigh = para[0].weight === "high";
              return (
                <Fragment key={pIdx}>
                  {pIdx > 0 && prevHigh && thisHigh && (
                    <div className="text-center text-foreground/25 tracking-[0.4em] text-sm py-2">· · ·</div>
                  )}
                  <p
                    ref={(el) => { paragraphRefs.current[pIdx] = el; }}
                    className={cn(
                      "scroll-mt-20 transition-opacity",
                      pIdx === 0 && "first-letter:font-serif first-letter:text-6xl first-letter:float-left first-letter:leading-[0.85] first-letter:pr-2 first-letter:pt-1",
                    )}
                  >
                    {para.map((b, bIdx) => (
                      <span
                        key={b.id}
                        ref={(el) => { branchRefs.current[b.id] = el; }}
                        data-bid={b.id}
                      >
                        <button
                          onClick={() => {
                            setRevealed((r) => (r === b.id ? null : b.id));
                            setBookmark(b.id);
                          }}
                          className={cn(
                            "text-left transition-colors",
                            revealed === b.id ? "bg-accent/10 rounded px-0.5" : "hover:bg-foreground/[0.03] rounded px-0.5",
                          )}
                        >
                          {b.text}
                        </button>
                        {revealed === b.id && (
                          <span className="text-[12px] text-foreground/40 lowercase ml-2 font-sans">
                            — {b.author}, {b.stakes} ★
                          </span>
                        )}
                        {bIdx < para.length - 1 && " "}
                      </span>
                    ))}
                  </p>
                </Fragment>
              );
            })}

            {/* decision-point divider */}
            <div ref={dividerRef} className="scroll-mt-24 pt-8">
              <div className="flex items-center gap-3 text-[10px] tracking-[0.3em] uppercase text-foreground/35">
                <span className="flex-1 h-px bg-foreground/10" />
                {isEnded ? "end of story" : "you're caught up"}
                <span className="flex-1 h-px bg-foreground/10" />
              </div>
              {!isEnded && (
                <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2">
                  <button
                    onClick={() =>
                      navigate({
                        to: "/s/$storyId",
                        params: { storyId: story.id },
                        hash: "pending",
                      })
                    }
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-foreground text-background text-[12px] lowercase font-medium hover:opacity-90 transition-opacity"
                  >
                    jump to vote
                    <ArrowDown className="size-3.5" />
                  </button>
                  <button
                    onClick={scrollToTop}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full ring-1 ring-foreground/15 text-[12px] lowercase text-foreground/70 hover:text-foreground hover:ring-foreground/40 transition-colors"
                  >
                    <ArrowUp className="size-3.5" />
                    read from start
                  </button>
                </div>
              )}
              <p className="text-center text-[11px] text-foreground/35 lowercase mt-4">
                {isEnded
                  ? "scroll up to revisit any beat."
                  : "scroll up to read backwards through the story."}
              </p>
            </div>

            <div className="pt-10 text-center">
              <Link
                to="/s/$storyId"
                params={{ storyId: story.id }}
                className="inline-block text-[12px] text-foreground/50 hover:text-foreground lowercase font-sans"
              >
                ← back to live
              </Link>
            </div>
          </article>
        )}
      </main>
    </div>
  );
}
