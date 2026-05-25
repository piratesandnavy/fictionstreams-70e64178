import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { getStory } from "@/lib/mock-stories";
import type { Branch } from "@/lib/mock-story";
import { ChevronLeft } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useShortcuts } from "@/lib/use-shortcuts";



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
  const canonical = story.canonical ?? [];
  const [revealed, setRevealed] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);
  const paragraphRefs = useRef<(HTMLParagraphElement | null)[]>([]);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 250);
    return () => clearTimeout(t);
  }, []);

  // group branches into paragraphs: a high-weight branch starts a new paragraph
  const paragraphs: Branch[][] = [];
  canonical.forEach((b: Branch) => {
    if (b.weight === "high" || paragraphs.length === 0) {
      paragraphs.push([b]);
    } else {
      paragraphs[paragraphs.length - 1].push(b);
    }
  });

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

      <main className="max-w-[640px] mx-auto px-8 py-12 pb-32">
        {!ready ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-4 w-3/4 bg-foreground/5 rounded" />
            <div className="h-4 w-full bg-foreground/5 rounded" />
            <div className="h-4 w-5/6 bg-foreground/5 rounded" />
            <div className="h-4 w-2/3 bg-foreground/5 rounded mt-8" />
            <div className="h-4 w-full bg-foreground/5 rounded" />
          </div>
        ) : (
          <article className="font-serif text-[19px] leading-[1.7] text-foreground/85 space-y-7">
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

                    {para.map((b: Branch, bIdx: number) => (
                      <span key={b.id}>
                        <button
                          onClick={() => setRevealed((r) => (r === b.id ? null : b.id))}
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
