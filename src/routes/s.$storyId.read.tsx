import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getStoryFn, listStoriesFn } from "@/lib/stories.functions";
import type { Branch } from "@/lib/mock-story";
import { ArrowDown, ArrowUp, BookmarkCheck, BookOpen, ArrowRight, Link2, Share2, MessageSquare } from "lucide-react";
import { BranchNotes } from "@/components/fs/BranchNotes";
import { BackButton } from "@/components/fs/BackButton";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useShortcuts } from "@/lib/use-shortcuts";
import { useReaderState } from "@/lib/use-reader-state";
import { useReaderPrefs, SIZE_PX, MEASURE_PX, type ReaderSize } from "@/lib/use-reader-prefs";
import { ReaderSettings } from "@/components/fs/ReaderSettings";
import { ReaderProgress, readerCounterLabel } from "@/components/fs/ReaderProgress";
import { BeatSelectionBar, type Selection } from "@/components/fs/BeatSelectionBar";
import type { Highlight } from "@/lib/reader.functions";
import { useFsUi } from "@/components/fs/FsUiContext";
import { BranchReactions } from "@/components/fs/BranchReactions";
import { DesktopShell, RailSection } from "@/components/fs/DesktopShell";


const storyQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ["story", id],
    queryFn: () => getStoryFn({ data: { id } }),
  });

const storiesListQueryOptions = queryOptions({
  queryKey: ["stories"],
  queryFn: () => listStoriesFn(),
});

export const Route = createFileRoute("/s/$storyId/read")({
  validateSearch: (search: Record<string, unknown>): { beat?: string } => ({
    beat: typeof search.beat === "string" ? search.beat : undefined,
  }),
  loader: async ({ params, context }) => {
    const story = await context.queryClient.ensureQueryData(storyQueryOptions(params.storyId));
    if (!story) throw notFound();
    context.queryClient.ensureQueryData(storiesListQueryOptions);
    return { story };
  },
  head: ({ params, loaderData }) => {
    const url = `https://fictionstreams.com/s/${params.storyId}/read`;
    const story = loaderData?.story;
    const title = story ? `read ${story.title} — fictionstreams` : "read — fictionstreams";
    const description = story
      ? `Read ${story.title} on fictionstreams — a distraction-free reader for the collaborative micro-fiction by ${story.author}. Bookmark, highlight, and pick up where you left off.`
      : "Distraction-free reader for collaborative micro-fiction on fictionstreams.";
    const meta: Array<Record<string, string>> = [
      { title },
      { name: "description", content: description.slice(0, 300) },
      { property: "og:title", content: title },
      { property: "og:description", content: description.slice(0, 300) },
      { property: "og:type", content: "article" },
      { property: "og:url", content: url },
    ];
    if (story?.cover) {
      meta.push({ property: "og:image", content: story.cover });
      meta.push({ name: "twitter:image", content: story.cover });
    }
    return {
      meta,
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: ReaderRoute,
  errorComponent: ({ error }) => (
    <div className="min-h-screen flex items-center justify-center px-6 text-center">
      <p className="text-sm text-foreground/60 lowercase">couldn't load story: {error.message}</p>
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

type GateChoice = "resume" | "start" | "latest";

function ReaderRoute() {
  const { storyId } = Route.useParams();
  const { data: storyMaybe } = useSuspenseQuery(storyQueryOptions(storyId));
  const { data: stories } = useSuspenseQuery(storiesListQueryOptions);
  const story = storyMaybe!;
  const { user } = useFsUi();
  if (story.archived && user?.id !== story.authorId) throw notFound();
  const { beat: deepLinkBeat } = Route.useSearch();
  const navigate = useNavigate();
  const canonical = story.canonical ?? [];
  const isEnded = story.status === "ended";
  const {
    bookmark,
    setBookmark,
    clear,
    highlights,
    addHighlight,
    removeHighlight,
  } = useReaderState(story.id);

  // Pick the "next" story for end-of-reader continuity: prefer live or ending-soon
  // stories that have canonical content, excluding the current one.
  const nextStory = useMemo(() => {
    const candidates = stories.filter(
      (s) =>
        s.id !== story.id &&
        s.status !== "ended" &&
        s.status !== "upcoming" &&
        (s.canonical?.length ?? 0) > 0,
    );
    return candidates[0] ?? stories.find((s) => s.id !== story.id && (s.canonical?.length ?? 0) > 0);
  }, [story.id, stories]);

  const [revealed, setRevealed] = useState<string | null>(deepLinkBeat ?? null);
  const [ready, setReady] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);
  const [currentBeatIndex, setCurrentBeatIndex] = useState(0);
  const [bookmarkOffscreen, setBookmarkOffscreen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  // Track whether the user is being auto-resumed at a bookmark (affects drop-cap + header CTA).
  const [resumedAtBookmark, setResumedAtBookmark] = useState(false);
  const { prefs, update: updatePref } = useReaderPrefs();
  const paragraphRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const branchRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const dividerRef = useRef<HTMLDivElement | null>(null);
  const articleRef = useRef<HTMLElement | null>(null);
  const initialScrollDoneRef = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 200);
    return () => clearTimeout(t);
  }, []);


  // If a deep-link beat is provided, set the bookmark to it and scroll once ready.
  useEffect(() => {
    if (!ready || !deepLinkBeat) return;
    setBookmark(deepLinkBeat);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const el = branchRefs.current[deepLinkBeat];
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, deepLinkBeat]);

  // One paragraph per beat — every canonical entry is its own block.
  const paragraphs: Branch[][] = useMemo(
    () => canonical.map((b: Branch) => [b]),
    [canonical],
  );

  const lastBranchId = canonical[canonical.length - 1]?.id;
  const bookmarkIndex = useMemo(() => {
    if (!bookmark) return -1;
    return canonical.findIndex((b: Branch) => b.id === bookmark.branchId);
  }, [bookmark, canonical]);

  const hasResume =
    bookmarkIndex >= 0 && bookmark!.branchId !== lastBranchId;
  const isCaughtUp = bookmarkIndex >= 0 && bookmark!.branchId === lastBranchId;

  // ---- gate actions ----
  const scrollToBookmark = useCallback(() => {
    if (!bookmark) return;
    const el = branchRefs.current[bookmark.branchId];
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [bookmark]);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const scrollToDivider = useCallback(() => {
    dividerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);

  // Initial scroll: deep-link beat → bookmark → top. Runs once when ready.
  useEffect(() => {
    if (!ready || initialScrollDoneRef.current) return;
    if (deepLinkBeat) {
      initialScrollDoneRef.current = true;
      return; // handled by the deep-link effect above
    }
    initialScrollDoneRef.current = true;
    if (bookmark && canonical.length > 0) {
      const last = canonical[canonical.length - 1];
      const isLast = bookmark.branchId === last?.id;
      if (!isLast) {
        setResumedAtBookmark(true);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const el = branchRefs.current[bookmark.branchId];
            el?.scrollIntoView({ behavior: "auto", block: "center" });
          });
        });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "auto" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // intersection observer: track current paragraph for bookmark + floating button visibility
  useEffect(() => {
    if (!ready) return;
    let lastSet = "";
    let timer: ReturnType<typeof setTimeout> | null = null;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (!visible) return;
        const id = (visible.target as HTMLElement).dataset.bid;
        if (!id) return;
        const idx = canonical.findIndex((b: Branch) => b.id === id);
        if (idx >= 0) setCurrentBeatIndex(idx);
        if (id === lastSet) return;
        lastSet = id;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => setBookmark(id), 500);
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

  // observe whether the bookmarked branch is in the viewport — for floating resume
  useEffect(() => {
    if (!ready || !bookmark) return;
    const el = branchRefs.current[bookmark.branchId];
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const e = entries[0];
        setBookmarkOffscreen(!e.isIntersecting);
      },
      { threshold: 0.2 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [ready, bookmark]);

  const jumpTo = (idx: number) => {
    const clamped = Math.max(0, Math.min(paragraphs.length - 1, idx));
    setActiveChapter(clamped);
    paragraphRefs.current[clamped]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const bumpSize = (dir: 1 | -1) => {
    const order: ReaderSize[] = ["s", "m", "l"];
    const i = order.indexOf(prefs.size);
    const next = order[Math.max(0, Math.min(order.length - 1, i + dir))];
    if (next !== prefs.size) updatePref("size", next);
  };

  useShortcuts(
    {
      j: () => jumpTo(activeChapter + 1),
      k: () => jumpTo(activeChapter - 1),
      r: () => setSettingsOpen((o) => !o),
      "+": () => bumpSize(1),
      "=": () => bumpSize(1),
      "-": () => bumpSize(-1),
    },
    [activeChapter, paragraphs.length, prefs.size],
  );

  const showArticle = ready;
  const startFromTop = useCallback(() => {
    clear();
    setResumedAtBookmark(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [clear]);


  // Word-count for remaining beats, computed lazily on index change.
  const remainingWords = useMemo(() => {
    return canonical
      .slice(currentBeatIndex)
      .reduce((acc: number, b: Branch) => acc + (b.text?.split(/\s+/).length ?? 0), 0);
  }, [canonical, currentBeatIndex]);

  const inArticle = showArticle && canonical.length > 0;
  const measurePx = MEASURE_PX[prefs.measure];
  const sizePx = SIZE_PX[prefs.size];

  // Group highlights by branch for cheap lookup at render.
  const highlightsByBranch = useMemo(() => {
    const m = new Map<string, Highlight[]>();
    for (const h of highlights) {
      const arr = m.get(h.branchId) ?? [];
      arr.push(h);
      m.set(h.branchId, arr);
    }
    return m;
  }, [highlights]);

  // Detect a selection that is fully inside one beat span and surface the toolbar.
  useEffect(() => {
    if (!showArticle) return;
    const onSelect = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setSelection(null);
        return;
      }
      const range = sel.getRangeAt(0);
      const startEl =
        range.startContainer.nodeType === Node.ELEMENT_NODE
          ? (range.startContainer as Element)
          : range.startContainer.parentElement;
      const endEl =
        range.endContainer.nodeType === Node.ELEMENT_NODE
          ? (range.endContainer as Element)
          : range.endContainer.parentElement;
      const startBeat = startEl?.closest("[data-bid]") as HTMLElement | null;
      const endBeat = endEl?.closest("[data-bid]") as HTMLElement | null;
      if (!startBeat || startBeat !== endBeat) {
        setSelection(null);
        return;
      }
      const branchId = startBeat.dataset.bid!;
      const branch = canonical.find((b: Branch) => b.id === branchId);
      if (!branch) {
        setSelection(null);
        return;
      }
      const selected = sel.toString();
      if (!selected || selected.length < 2) {
        setSelection(null);
        return;
      }
      const start = branch.text.indexOf(selected);
      if (start < 0) {
        setSelection(null);
        return;
      }
      const rect = range.getBoundingClientRect();
      setSelection({
        branchId,
        text: selected,
        startOffset: start,
        endOffset: start + selected.length,
        rect: { top: rect.top, left: rect.left + rect.width / 2 },
      });
    };
    document.addEventListener("selectionchange", onSelect);
    return () => document.removeEventListener("selectionchange", onSelect);
  }, [showArticle, canonical]);

  const copyBeatLink = useCallback(
    (branchId: string) => {
      const url = `${window.location.origin}/s/${story.id}/read?beat=${encodeURIComponent(branchId)}`;
      navigator.clipboard
        .writeText(url)
        .then(() => toast.success("link copied"))
        .catch(() => toast.error("couldn't copy link"));
    },
    [story.id],
  );

  const handleHighlightSelection = useCallback(() => {
    if (!selection) return;
    addHighlight({
      branchId: selection.branchId,
      selectedText: selection.text,
      startOffset: selection.startOffset,
      endOffset: selection.endOffset,
    });
    window.getSelection()?.removeAllRanges();
    setSelection(null);
  }, [selection, addHighlight]);

  const handleSelectionCopyLink = useCallback(() => {
    if (!selection) return;
    copyBeatLink(selection.branchId);
    setSelection(null);
  }, [selection, copyBeatLink]);

  const handleSelectionNote = useCallback(
    (note: string) => {
      if (!selection) return;
      addHighlight({
        branchId: selection.branchId,
        selectedText: selection.text,
        startOffset: selection.startOffset,
        endOffset: selection.endOffset,
        note,
      });
      window.getSelection()?.removeAllRanges();
      setSelection(null);
    },
    [selection, addHighlight],
  );



  return (
    <div
      className="min-h-screen bg-background text-foreground"
      data-reader-reduce-motion={prefs.reduceMotion ? "true" : "false"}
    >
      <header className="sticky top-0 z-20 bg-background/85 backdrop-blur-sm">
        <div
          className="mx-auto px-6 py-3 flex items-center gap-3"
          style={{ maxWidth: `${measurePx}px` }}
        >
          <BackButton fallback={{ to: "/s/$storyId", params: { storyId: story.id } }} label="back to story" />
          <h1 className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-foreground/60 truncate font-medium m-0">
            <BookOpen className="size-3.5" aria-hidden />
            read mode
          </h1>
          <span className="ml-auto text-[10px] text-foreground/40 lowercase tabular-nums">
            {inArticle
              ? readerCounterLabel({
                  current: currentBeatIndex,
                  total: canonical.length,
                  remainingWords,
                })
              : `${canonical.length} beats`}
          </span>
          <ReaderSettings
            prefs={prefs}
            update={updatePref}
            open={settingsOpen}
            onOpenChange={setSettingsOpen}
          />
        </div>
        {inArticle && (
          <ReaderProgress current={currentBeatIndex} total={canonical.length} />
        )}
      </header>

      {/* ====== GATE ====== */}
      {showGate && (
        <main className="max-w-[640px] mx-auto px-6 pt-6 pb-20 animate-in fade-in duration-300">
          <div className="rounded-2xl overflow-hidden ring-1 ring-foreground/10 bg-foreground/[0.02]">
            <div className="aspect-[16/9] relative">
              <img src={story.cover} alt="" className="absolute inset-0 size-full object-cover" />
            </div>

            <div className="px-5 pt-4">
              <h1 className="font-serif text-3xl lowercase leading-tight text-foreground">{story.title}</h1>
              <p className="text-[13px] text-foreground/60 lowercase mt-1">{story.tagline}</p>
            </div>

            <div className="px-5 pt-3 pb-1 text-[10px] text-foreground/45 lowercase tabular-nums">
              {story.contributors} authors · {story.seasonsCount} season{story.seasonsCount !== 1 ? "s" : ""} · {canonical.length} beats · {story.stakes} ★
            </div>
            <div className="p-5 space-y-3">
              <GateButton
                primary={hasResume}
                disabled={!hasResume}
                icon={<BookOpen className="size-5" />}
                label="pick up where you left off"
                meta={
                  hasResume
                    ? `beat ${bookmarkIndex + 1} of ${canonical.length}`
                    : "no saved position yet"
                }
                onClick={() => {
                  if (hasResume) pickGate("resume");
                }}
              />

              <GateButton
                primary={!hasResume && !isCaughtUp}
                icon={<ArrowUp className="size-5" />}
                label="start from the beginning"
                meta={`${canonical.length} beats · ~${Math.max(1, Math.round(canonical.length * 0.4))} min`}
                onClick={() => pickGate("start")}
              />

              {!isEnded && (
                <GateButton
                  primary={isCaughtUp}
                  icon={<ArrowDown className="size-5" />}
                  label={isCaughtUp ? "jump to the live round" : "jump to the vote"}
                  meta={
                    story.closesAt && roundCountdown.phase !== "closed" && roundCountdown.phase !== "pending"
                      ? `decision point · voting closes in ${roundCountdown.label}`
                      : "decision point · voting closed"
                  }
                  onClick={() =>
                    navigate({
                      to: "/s/$storyId",
                      params: { storyId: story.id },
                      hash: "pending",
                    })
                  }
                />
              )}

              {hasResume && (
                <button
                  onClick={() => {
                    clear();
                    pickGate("start");
                  }}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-[11px] text-foreground/45 hover:text-foreground/80 lowercase transition-colors"
                >
                  <RotateCcw className="size-3" />
                  clear bookmark and start over
                </button>
              )}
            </div>

            <button
              onClick={() => {
                const url = `${window.location.origin}/s/${story.id}/read`;
                const shareData = { title: story.title, text: `read "${story.title}" on fictionstreams`, url };
                if (typeof navigator !== "undefined" && typeof (navigator as Navigator).share === "function") {
                  (navigator as Navigator).share(shareData).catch(() => {});
                } else if (typeof navigator !== "undefined" && navigator.clipboard) {
                  navigator.clipboard
                    .writeText(url)
                    .then(() => toast.success("link copied — share with a friend"))
                    .catch(() => toast.error("couldn't copy link"));
                }
              }}
              className="mt-4 mx-auto flex items-center justify-center gap-1.5 px-3 py-2 text-[11px] text-foreground/50 hover:text-foreground/80 lowercase transition-colors"
            >
              <Share2 className="size-3" />
              share this story with a friend
            </button>
          </div>
        </main>
      )}

      {/* ====== ARTICLE ====== */}
      {showArticle && (
        <DesktopShell
          railTopClassName="top-20"
          left={
            canonical.length > 0 ? (
              <RailSection label="beats">
                <ol className="space-y-0.5">
                  {canonical.map((b, i) => {
                    const active = i === currentBeatIndex;
                    const bookmarked = bookmark?.branchId === b.id;
                    return (
                      <li key={b.id}>
                        <button
                          onClick={() => {
                            branchRefs.current[b.id]?.scrollIntoView({ behavior: "smooth", block: "center" });
                          }}
                          className={cn(
                            "w-full text-left flex items-baseline gap-2 px-2 py-1.5 rounded-md text-[11px] lowercase transition-colors",
                            active
                              ? "bg-accent/10 text-foreground"
                              : "text-foreground/55 hover:bg-foreground/[0.03] hover:text-foreground",
                          )}
                        >
                          <span className="text-foreground/35 tabular-nums shrink-0 w-6">
                            {i + 1}
                          </span>
                          <span className="font-serif truncate flex-1">
                            {b.text.slice(0, 60)}
                          </span>
                          {bookmarked && (
                            <BookmarkCheck className="size-3 text-accent shrink-0" />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </RailSection>
            ) : null
          }
          right={
            <div>
              <RailSection label="progress">
                <div className="text-[11px] text-foreground/60 lowercase space-y-1.5">
                  <div className="flex justify-between">
                    <span>beat</span>
                    <span className="tabular-nums text-foreground/85">
                      {currentBeatIndex + 1} / {canonical.length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>words left</span>
                    <span className="tabular-nums text-foreground/85">
                      ~{remainingWords.toLocaleString()}
                    </span>
                  </div>
                </div>
              </RailSection>
              {nextStory && (
                <RailSection label="up next">
                  <Link
                    to="/s/$storyId/read"
                    params={{ storyId: nextStory.id }}
                    search={{ beat: undefined }}
                    className="block group rounded-xl overflow-hidden ring-1 ring-foreground/10 hover:ring-foreground/30 transition-all bg-foreground/[0.02]"
                  >
                    <div className="aspect-[16/10] relative">
                      <img src={nextStory.cover} alt="" className="absolute inset-0 size-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
                    </div>
                    <div className="p-3">
                      <div className="font-serif text-sm lowercase line-clamp-1">{nextStory.title}</div>
                      <div className="text-[10px] text-foreground/50 lowercase line-clamp-2 mt-0.5">{nextStory.tagline}</div>
                    </div>
                  </Link>
                </RailSection>
              )}
            </div>
          }
          center={
        <main
          className="mx-auto px-8 py-8 pb-32"
          style={{ maxWidth: `${measurePx}px` }}
        >

          {!ready ? null : (
            <article
              ref={articleRef}
              data-reader-theme={prefs.theme}
              className={cn(
                "leading-[1.7] space-y-7 transition-colors",
                prefs.family === "serif" ? "font-serif" : "font-sans",
                prefs.theme === "default" && "text-foreground/85",
              )}
              style={{ fontSize: `${sizePx}px` }}
            >
              {paragraphs.map((para, pIdx) => {
                return (
                  <Fragment key={pIdx}>
                    <p
                      ref={(el) => { paragraphRefs.current[pIdx] = el; }}
                      className={cn(
                        "scroll-mt-20 transition-opacity",
                        pIdx === 0 && gateChoice === "start" && "first-letter:font-serif first-letter:text-6xl first-letter:float-left first-letter:leading-[0.85] first-letter:pr-2 first-letter:pt-1",
                      )}
                    >
                      {para.map((b, bIdx) => {
                        const beatHls = highlightsByBranch.get(b.id) ?? [];
                        return (
                          <span
                            key={b.id}
                            ref={(el) => { branchRefs.current[b.id] = el; }}
                            data-bid={b.id}
                            className={cn(
                              "group/beat rounded px-0.5 transition-colors",
                              revealed === b.id
                                ? "bg-accent/10"
                                : bookmark?.branchId === b.id
                                  ? "bg-accent/[0.06]"
                                  : "hover:bg-foreground/[0.03]",
                            )}
                            onClick={(e) => {
                              // Don't fire when user is selecting text.
                              if (window.getSelection()?.toString()) return;
                              // Ignore clicks coming from in-beat affordances.
                              if ((e.target as HTMLElement).closest("[data-beat-action]")) return;
                              setRevealed((r) => (r === b.id ? null : b.id));
                              setBookmark(b.id);
                            }}
                          >
                            <BeatText
                              text={b.text}
                              highlights={beatHls}
                              onHighlightClick={(id) => removeHighlight(id)}
                            />
                            <button
                              type="button"
                              data-beat-action="copy"
                              onClick={(e) => {
                                e.stopPropagation();
                                copyBeatLink(b.id);
                              }}
                              aria-label="copy link to beat"
                              className="ml-1 inline-flex items-center align-middle opacity-0 group-hover/beat:opacity-60 hover:!opacity-100 transition-opacity"
                            >
                              <Link2 className="size-3" />
                            </button>
                            {revealed === b.id && (
                              <RevealedBeatPanel branch={b} storyId={story.id} />
                            )}
                            {bIdx < para.length - 1 && " "}
                          </span>
                        );
                      })}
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

              {/* next-story continuity card */}
              {nextStory && (
                <div className="pt-10">
                  <div className="text-[10px] tracking-[0.3em] uppercase text-foreground/35 text-center mb-3">
                    keep reading
                  </div>
                  <Link
                    to="/s/$storyId/read"
                    params={{ storyId: nextStory.id }}
                    search={{ beat: undefined }}
                    className="block group rounded-2xl overflow-hidden ring-1 ring-foreground/10 hover:ring-foreground/30 transition-all bg-foreground/[0.02]"
                  >
                    <div className="flex items-stretch gap-3">
                      <div className="w-24 shrink-0 relative">
                        <img
                          src={nextStory.cover}
                          alt=""
                          className="absolute inset-0 size-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                      </div>
                      <div className="flex-1 min-w-0 py-3 pr-3">
                        <div className="text-[10px] text-foreground/40 lowercase">
                          {nextStory.status === "ending-soon"
                            ? "closing soon · jump in"
                            : nextStory.status === "live"
                              ? "live now"
                              : "new"}
                        </div>
                        <div className="font-serif text-lg lowercase leading-tight mt-0.5 line-clamp-1">
                          {nextStory.title}
                        </div>
                        <div className="text-[11px] text-foreground/55 lowercase line-clamp-2 leading-snug mt-1">
                          {nextStory.tagline}
                        </div>
                      </div>
                      <div className="flex items-center pr-4 text-foreground/40 group-hover:text-foreground transition-colors">
                        <ArrowRight className="size-4" />
                      </div>
                    </div>
                  </Link>
                </div>
              )}

              <div className="pt-8 text-center">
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
        }
        />
      )}


      {/* ====== Floating "jump back to bookmark" ====== */}
      {showArticle && bookmark && bookmarkIndex >= 0 && bookmarkOffscreen && (
        <button
          onClick={scrollToBookmark}
          className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-foreground text-background text-[12px] lowercase font-medium shadow-lg shadow-foreground/20 hover:opacity-90 transition-opacity animate-in fade-in slide-in-from-bottom-2 duration-300"
          aria-label="jump to bookmark"
        >
          <BookmarkCheck className="size-3.5 text-accent" />
          jump to beat {bookmarkIndex + 1}
        </button>
      )}

      <BeatSelectionBar
        selection={selection}
        onHighlight={handleHighlightSelection}
        onCopyLink={handleSelectionCopyLink}
        onAddNote={handleSelectionNote}
        onDismiss={() => {
          window.getSelection()?.removeAllRanges();
          setSelection(null);
        }}
      />
    </div>
  );
}

function BeatText({
  text,
  highlights,
  onHighlightClick,
}: {
  text: string;
  highlights: Highlight[];
  onHighlightClick: (id: string) => void;
}) {
  // Merge non-overlapping, in-bounds highlights into segmented render.
  const segments = useMemo(() => {
    const valid = highlights
      .filter((h) => h.startOffset >= 0 && h.endOffset <= text.length && h.endOffset > h.startOffset)
      // Only keep highlights whose stored text still matches (tolerate beat-text edits).
      .filter((h) => text.slice(h.startOffset, h.endOffset) === h.selectedText)
      .sort((a, b) => a.startOffset - b.startOffset);
    const out: Array<{ type: "text" | "hl"; text: string; id?: string; note?: string | null }> = [];
    let cursor = 0;
    for (const h of valid) {
      if (h.startOffset < cursor) continue; // skip overlap
      if (h.startOffset > cursor) out.push({ type: "text", text: text.slice(cursor, h.startOffset) });
      out.push({ type: "hl", text: text.slice(h.startOffset, h.endOffset), id: h.id, note: h.note });
      cursor = h.endOffset;
    }
    if (cursor < text.length) out.push({ type: "text", text: text.slice(cursor) });
    return out;
  }, [text, highlights]);

  if (segments.length === 0) return <>{text}</>;

  return (
    <>
      {segments.map((s, i) =>
        s.type === "text" ? (
          <Fragment key={i}>{s.text}</Fragment>
        ) : (
          <mark
            key={i}
            data-beat-action="highlight"
            title={s.note ? `note: ${s.note} — click to remove` : "click to remove highlight"}
            onClick={(e) => {
              e.stopPropagation();
              if (s.id) onHighlightClick(s.id);
            }}
            className="bg-accent/30 text-inherit rounded-sm px-0.5 cursor-pointer hover:bg-accent/50 transition-colors"
          >
            {s.text}
          </mark>
        ),
      )}
    </>
  );
}


function RevealedBeatPanel({ branch, storyId }: { branch: Branch; storyId: string }) {
  const [notesOpen, setNotesOpen] = useState(false);
  const shareBeat = useCallback(() => {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/s/${storyId}/read?beat=${encodeURIComponent(branch.id)}`;
    const snippet = branch.text.length > 80 ? branch.text.slice(0, 80).trim() + "…" : branch.text;
    const shareData = { title: "fictionstreams", text: `"${snippet}"`, url };
    const nav = typeof navigator !== "undefined" ? navigator : undefined;
    if (nav && typeof nav.share === "function") {
      nav.share(shareData).catch(() => {});
      return;
    }
    if (nav?.clipboard) {
      nav.clipboard.writeText(url)
        .then(() => toast.success("link copied"))
        .catch(() => toast.error("couldn't share"));
    }
  }, [branch, storyId]);

  return (
    <span className="block mt-2 font-sans" data-beat-action="panel" onClick={(e) => e.stopPropagation()}>
      <span className="block text-[12px] text-foreground/40 lowercase">
        — {branch.author}, {branch.stakes} ★
      </span>
      <span className="block mt-2 flex flex-wrap items-center gap-2">
        <BranchReactions initial={branch.reactions} />
        <button
          type="button"
          data-beat-action="note"
          onClick={() => setNotesOpen((v) => !v)}
          className={cn(
            "flex items-center gap-1 px-2 py-1 rounded-full text-[10px] lowercase ring-1 transition-colors",
            notesOpen
              ? "ring-foreground/20 bg-foreground/[0.04] text-foreground"
              : "ring-foreground/5 text-foreground/45 hover:ring-foreground/20 hover:text-foreground/70",
          )}
        >
          <MessageSquare className="size-3" />
          <span>note</span>
          {branch.notes && branch.notes.length > 0 && (
            <span className="tabular-nums opacity-70">{branch.notes.length}</span>
          )}
        </button>
        <button
          type="button"
          data-beat-action="share"
          onClick={shareBeat}
          aria-label="share this beat"
          title="share this beat"
          className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] lowercase ring-1 ring-foreground/5 text-foreground/45 hover:ring-foreground/20 hover:text-foreground/70 transition-colors"
        >
          <Share2 className="size-3" />
          <span>share</span>
        </button>
      </span>
      {notesOpen && (
        <span className="block" data-beat-action="notes">
          <BranchNotes initial={branch.notes} branchId={branch.id} />
        </span>
      )}
    </span>
  );
}


function GateButton({
  icon,
  label,
  meta,
  primary,
  disabled,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  meta: string;
  primary?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "w-full text-left p-4 rounded-xl transition-all group",
        disabled
          ? "bg-foreground/[0.02] ring-1 ring-foreground/5 opacity-50 cursor-not-allowed"
          : primary
          ? "bg-foreground text-background hover:opacity-95"
          : "bg-foreground/[0.03] ring-1 ring-foreground/10 hover:ring-foreground/30 hover:bg-foreground/[0.05]",
      )}
    >
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "size-10 rounded-full flex items-center justify-center shrink-0",
            primary && !disabled ? "bg-background/15" : "bg-foreground/[0.06]",
          )}
        >
          {icon}
        </span>
        <div className="flex-1 min-w-0">
          <div className={cn("text-[13px] lowercase font-medium", primary && !disabled ? "" : "text-foreground")}>{label}</div>
          <div className={cn("text-[10px] lowercase mt-0.5", primary && !disabled ? "text-background/60" : "text-foreground/45")}>
            {meta}
          </div>
        </div>
      </div>
    </button>
  );
}
