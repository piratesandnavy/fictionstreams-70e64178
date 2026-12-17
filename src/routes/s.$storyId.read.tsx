import { ProducerStudio } from "@/components/fs/ProducerStudio";
import { DropVisuals } from "@/components/fs/DropVisuals";
import { createFileRoute, Link, notFound, useLocation } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getStoryFn, listStoriesFn } from "@/lib/stories.functions";
import type { Branch } from "@/lib/mock-story";
import { ArrowUp, BookmarkCheck, BookOpen, ArrowRight, Clapperboard, Link2, Share2, MessagesSquare, GitBranch } from "lucide-react";
import { InlineBranchBox } from "@/components/fs/InlineBranchBox";
import { BackButton } from "@/components/fs/BackButton";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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
import { SoftDissolve } from "@/components/fs/SoftDissolve";
import { ReaderPendingBranches } from "@/components/fs/ReaderPendingBranches";
import { useRealtimeStory } from "@/lib/use-realtime-story";
import { ReaderDropVisual, useVisuals } from "@/components/fs/VisualFrame";
import { AuthorTools } from "@/components/fs/AuthorTools";
import { BeatText } from "@/components/fs/BeatText";
import { ReportButton } from "@/components/fs/ReportButton";
import { useRecordStoryRead } from "@/lib/use-record-story-read";
import { useBeatSelection } from "@/lib/use-beat-selection";
import { StoryLoungeDrawer } from "@/components/fs/StoryLoungeDrawer";
import { Button } from "@/components/ui/button";
import { useCanonCelebration } from "@/lib/use-canon-celebration";
import { readerScrollTarget } from "@/lib/story-entry";
import { cleanRallyHandle } from "@/lib/rally";
import { RallySlip } from "@/components/fs/RallySlip";
import socialPreview from "@/assets/walkthrough/social-preview.jpg.asset.json";
import { getRequestOrigin } from "@/lib/origin.functions";


const storyQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ["story", id],
    queryFn: () => getStoryFn({ data: { id } }),
    refetchInterval: 15_000,
  });

const storiesListQueryOptions = queryOptions({
  queryKey: ["stories"],
  queryFn: () => listStoriesFn(),
});

export const Route = createFileRoute("/s/$storyId/read")({
  validateSearch: (search: Record<string, unknown>): { beat?: string; lounge?: boolean; rally?: string; from?: string } => {
    const from = cleanRallyHandle(search.from);
    return {
    ...(typeof search.rally === "string" && search.rally ? { rally: search.rally } : {}),
    ...(from ? { from } : {}),
    beat: typeof search.beat === "string" ? search.beat : undefined,
    ...(search.lounge === true || search.lounge === "true" ? { lounge: true } : {}),
  }; },
  loader: async ({ params, context }) => {
    const [story, origin] = await Promise.all([
      context.queryClient.ensureQueryData(storyQueryOptions(params.storyId)),
      getRequestOrigin(),
    ]);
    if (!story) throw notFound();
    context.queryClient.ensureQueryData(storiesListQueryOptions);
    return { story, origin };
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
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: url },
    ];
    const previewImage = story?.cover?.startsWith("https://")
      ? story.cover
      : loaderData
        ? `${loaderData.origin}${socialPreview.url}`
        : undefined;
    if (previewImage) {
      meta.push({ property: "og:image", content: previewImage });
      meta.push({ name: "twitter:image", content: previewImage });
    }
    return {
      meta,
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: ReaderRoute,
  errorComponent: ({ error }) => (
    <div className="min-h-screen flex items-center justify-center px-6 text-center">
      <p className="text-sm text-foreground/60 lowercase">couldn't load story: {error instanceof Error ? error.message : "unknown error"}</p>
    </div>
  ),
  notFoundComponent: () => (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-6">
      <p className="font-serif text-2xl lowercase">story not found.</p>
      <Link to="/" className="mt-4 text-[12px] text-foreground/50 hover:text-foreground lowercase">
        ← back to discovery
      </Link>
    </div>
  ),
});



function ReaderRoute() {
  const { storyId } = Route.useParams();
  const location = useLocation();
  useRealtimeStory(storyId);
  const { data: storyMaybe } = useSuspenseQuery(storyQueryOptions(storyId));
  const { data: stories } = useSuspenseQuery(storiesListQueryOptions);
  if (!storyMaybe) throw notFound();
  const story = storyMaybe;
  const { user } = useFsUi();
  if (story.archived && user?.id !== story.authorId) throw notFound();
  const { beat: deepLinkBeat, lounge: openLoungeInitially, rally: rallyId, from: rallyFrom } = Route.useSearch();
  const [rallyOpen, setRallyOpen] = useState(!!rallyId);
  const rallyProposal = rallyId ? (story.proposals ?? []).find((p) => p.id === rallyId) : undefined;
  const rallyMissing = !!rallyId && !rallyProposal;
  useEffect(() => {
    if (rallyMissing) toast("That round has wrapped — here's where the story stands now.", { id: "rally-wrapped" });
  }, [rallyMissing]);
  // A rally link lands on the open vote, not on the first drop.
  const entryHash = rallyId ? "pending" : location.hash;
  const [loungeOpen, setLoungeOpen] = useState(!!openLoungeInitially);
  const [loungeBranch, setLoungeBranch] = useState<string | null>(openLoungeInitially ? deepLinkBeat ?? null : null);
  const openLounge = (branchId: string | null) => { setLoungeBranch(branchId); setLoungeOpen(true); };
  const canonical = story.canonical ?? [];
  const electedIds = useCanonCelebration(story.id, canonical.map(b => b.id), (story.proposals ?? []).map(p => p.id));
  const { data: storyVisuals = [] } = useVisuals({ storyId: story.id });
  const isEnded = story.status === "ended";
  const {
    bookmark,
    isReady: bookmarkReady,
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
  const ready = true;
  const [positionedEntry, setPositionedEntry] = useState<string | null>(null);
  const entryKey = `${story.id}:${location.hash}:${deepLinkBeat ?? ""}`;
  const [activeChapter, setActiveChapter] = useState(0);
  const [currentBeatIndex, setCurrentBeatIndex] = useState(0);
  const [bookmarkOffscreen, setBookmarkOffscreen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  // Track whether the user is being auto-resumed at a bookmark (affects drop-cap + header CTA).
  const [resumedAtBookmark, setResumedAtBookmark] = useState(false);
  const { prefs, update: updatePref } = useReaderPrefs();
  const paragraphRefs = useRef<(HTMLDivElement | null)[]>([]);
  const branchRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const dividerRef = useRef<HTMLDivElement | null>(null);
  const articleRef = useRef<HTMLElement | null>(null);
  const initialScrollDoneRef = useRef<string | null>(null);
  useRecordStoryRead(storyId, positionedEntry === entryKey && !!user && canonical.length > 0, () => Object.values(branchRefs.current), canonical.length);

  // One paragraph per beat — every canonical entry is its own block.
  const paragraphs: Branch[][] = useMemo(
    () => canonical.map((b: Branch) => [b]),
    [canonical],
  );

  const bookmarkIndex = useMemo(() => {
    if (!bookmark) return -1;
    return canonical.findIndex((b: Branch) => b.id === bookmark.branchId);
  }, [bookmark, canonical]);

  const scrollToBookmark = useCallback(() => {
    if (!bookmark) return;
    const el = branchRefs.current[bookmark.branchId];
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [bookmark]);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);


  // Position the mounted article before revealing it; no competing resume timers.
  useLayoutEffect(() => {
    if (initialScrollDoneRef.current === entryKey) return;
    if (entryHash !== "pending" && !deepLinkBeat && !bookmarkReady) return;
    const target = readerScrollTarget(entryHash, deepLinkBeat, bookmark?.branchId, canonical.map((b) => b.id));
    if (target.kind === "pending") {
      dividerRef.current?.scrollIntoView({ behavior: "instant", block: "start" });
    } else if (target.kind === "beat" || target.kind === "bookmark") {
      branchRefs.current[target.id]?.scrollIntoView({ behavior: "instant", block: "center" });
      setResumedAtBookmark(target.kind === "bookmark");
      if (target.kind === "beat") setBookmark(target.id);
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    initialScrollDoneRef.current = entryKey;
    setPositionedEntry(entryKey);
  }, [entryKey, entryHash, deepLinkBeat, bookmarkReady, bookmark?.branchId, canonical, setBookmark]);

  // intersection observer: track current paragraph for bookmark + floating button visibility
  useEffect(() => {
    if (positionedEntry !== entryKey) return;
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
  }, [positionedEntry, entryKey, canonical.length]);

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

  // The reading theme recolors the whole page (and portaled menus), so it
  // lives on the document root while Reader Mode is open.
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === "default") {
      delete root.dataset["readerTheme"];
      return;
    }
    root.dataset["readerTheme"] = prefs.theme;
    return () => {
      delete root.dataset["readerTheme"];
    };
  }, [prefs.theme]);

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

  useBeatSelection(showArticle, canonical, setSelection);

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
    <SoftDissolve className="min-h-screen bg-background text-foreground">
      <div data-reader-reduce-motion={prefs.reduceMotion ? "true" : "false"}>
      <header className="sticky top-0 z-20 bg-background/85 backdrop-blur-sm">
        <div
          className="mx-auto px-6 py-3 flex items-center gap-3"
          style={{ maxWidth: `${measurePx}px` }}
        >
          <BackButton fallback={{ to: "/" }} label="back to discovery" />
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
              : `${canonical.length} drops`}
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




      {/* ====== ARTICLE ====== */}
      {positionedEntry !== entryKey && (
        <div role="status" className="fixed inset-x-0 top-24 z-10 text-center text-sm text-muted-foreground">
          Finding your reading place…
        </div>
      )}
      {/* Reader is intentionally single-column on desktop — side rails removed for focus. */}
      {showArticle && (
        <main
          className="mx-auto px-8 py-8 pb-20"
          style={{ maxWidth: `${measurePx}px`, visibility: positionedEntry === entryKey ? "visible" : "hidden" }}
          data-reader-positioned={positionedEntry === entryKey}
        >



          {!ready ? null : (
            <article
              ref={articleRef}
              className={cn(
                "leading-[1.7] tracking-[0.005em] space-y-7 transition-colors",
                prefs.family === "serif" ? "font-book" : "font-sans",
                "text-foreground",
              )}
              style={{ fontSize: `${sizePx}px` }}
            >
              {/* ====== INLINE STORY HEADER ====== */}
              <header className="not-prose space-y-4 pb-6 mb-4 border-b border-foreground/5 font-sans">
                {story.cover && (
                  <Link
                    to="/s/$storyId"
                    params={{ storyId: story.id }}
                    search={{ view: "jacket" }}
                    aria-label={`Story details and credits for ${story.title}`}
                    title="Story details & credits"
                    className="block aspect-[16/9] w-full rounded-2xl overflow-hidden ring-1 ring-foreground/5 bg-foreground/[0.02] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4"
                  >
                    <img src={story.cover} alt="" className="size-full object-cover" />
                  </Link>
                )}
                <div className="space-y-1.5">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <h1 className="min-w-0 font-serif text-[1.58em] leading-tight text-foreground">{story.title}</h1>
                    <div className="shrink-0 pt-1 flex flex-col items-end gap-1.5">
                    <ProducerStudio compact target={{ storyId: story.id }} />
                    {!!user?.id && user.id === story.authorId && (
                                  <AuthorTools
                                    inline
                                    storyOnly
                                    visible
                                    closed={false}
                                    onCloseRound={() => {}}
                                    onPinBeat={() => {}}
                                    onMarkCanon={() => {}}
                                    storyId={story.id}
                                    storyTitle={story.title}
                                    storyTagline={story.tagline}
                                    currentCover={story.cover}
                                    archived={!!story.archived}
                                  />)}
                    </div>
                  </div>
                  {story.tagline && (
                    <p className="text-[max(12px,0.7em)] leading-snug text-foreground/65">{story.tagline}</p>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[max(10px,0.56em)] text-foreground/65 lowercase tabular-nums">
                    by {story.author} · {canonical.length} beat{canonical.length !== 1 ? "s" : ""} · ~{Math.max(1, Math.round(canonical.length * 0.4))} min
                  </p>
                  {resumedAtBookmark && (
                    <button
                      onClick={startFromTop}
                      className="text-[11px] text-foreground/45 hover:text-foreground lowercase transition-colors"
                    >
                      read from start ↑
                    </button>
                  )}
                </div>
              </header>


              {paragraphs.map((para, pIdx) => {
                return (
                  <Fragment key={pIdx}>
                    <div
                      ref={(el) => { paragraphRefs.current[pIdx] = el; }}
                      className={cn(
                        "scroll-mt-20 transition-opacity",
                        pIdx === 0 && !resumedAtBookmark && !deepLinkBeat && "first-letter:font-serif first-letter:text-6xl first-letter:float-left first-letter:leading-[0.85] first-letter:pr-2 first-letter:pt-1",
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
                              "group/beat inline-block rounded px-0.5 transition-colors",
                              electedIds.includes(b.id) && "animate-canon-election ring-1 ring-accent/40 bg-accent/10",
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
                            {electedIds.includes(b.id) && <span className="mb-2 block font-sans text-xs font-semibold leading-normal text-accent-foreground">✦ Elected to canon by the community</span>}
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
                              aria-label="copy link to drop"
                              className="ml-1 inline-flex items-center align-middle opacity-0 group-hover/beat:opacity-60 hover:!opacity-100 transition-opacity"
                            >
                              <Link2 className="size-3" />
                            </button>
                            {revealed === b.id && (
                              <RevealedBeatPanel branch={b} storyId={story.id} onLounge={() => openLounge(b.id)} poolParentId={!isEnded && story.status !== "upcoming" ? canonical[canonical.length - 1]?.id : undefined} />
                            )}
                            {bIdx < para.length - 1 && " "}
                          </span>
                        );
                      })}
                    </div>
                    {para.map((b) => (
                      <ReaderDropVisual key={`v-${b.id}`} visuals={storyVisuals.filter((v) => v.branchId === b.id)} />
                    ))}
                  </Fragment>
                );
              })}

              {/* decision-point divider */}
              <div id="pending" ref={dividerRef} className="scroll-mt-12 pt-6">
                {isEnded ? (
                  <>
                    <div className="flex items-center gap-3 text-[10px] tracking-[0.3em] uppercase text-foreground/35">
                      <span className="flex-1 h-px bg-foreground/10" />
                      end of story
                      <span className="flex-1 h-px bg-foreground/10" />
                    </div>
                    <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2">
                      <button
                        onClick={scrollToTop}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full ring-1 ring-foreground/15 text-[12px] lowercase text-foreground/70 hover:text-foreground hover:ring-foreground/40 transition-colors"
                      >
                        <ArrowUp className="size-3.5" />
                        read from start
                      </button>
                    </div>
                    <p className="text-center text-[11px] text-foreground/35 lowercase mt-4">
                      scroll up to revisit any drop.
                    </p>
                  </>
                ) : (
                  <div className="text-center">
                    <span className="mx-auto mb-4 block h-px w-16 bg-foreground/12" />
                    <h2 className="font-serif text-[1.5em] leading-[1.2] text-balance text-foreground">
                      Your votes will determine the next drop of the story…
                    </h2>
                  </div>
                )}
              {electedIds.length > 0 && <div role="status" className="my-4 rounded-2xl border border-accent/40 bg-accent/10 p-4 font-sans text-sm leading-normal">
                <p className="font-semibold">✦ Your community elected a new drop</p>
                <button type="button" className="mt-2 min-h-11 text-xs font-medium underline underline-offset-4" onClick={() => {
                  const id = electedIds[electedIds.length - 1];
                  if (id) { setRevealed(id); branchRefs.current[id]?.scrollIntoView({ behavior: "instant", block: "center" }); }
                }}>Read winning drop</button>
              </div>}
              {!isEnded && story.status !== "upcoming" && (
                <ReaderPendingBranches
                  storyId={story.id}
                  storyTitle={story.title}
                  proposals={story.proposals ?? []}
                  parent={canonical[canonical.length - 1]}
                  closesAt={story.closesAt}
                  cast={story.cast ?? []}
                />
              )}
              </div>

              {/* next-story continuity card */}
              {nextStory && (
                <div className="pt-6">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="text-[10px] tracking-[0.3em] uppercase text-foreground/35">keep reading</span>
                    <Link to="/" className="text-[11px] text-foreground/50 hover:text-foreground lowercase font-sans">← back to discovery</Link>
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
                        <div className="font-serif text-lg leading-tight mt-0.5 line-clamp-1">
                          {nextStory.title}
                        </div>
                        <div className="text-[11px] text-foreground/55 line-clamp-2 leading-snug mt-1">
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

              {!nextStory && (
                <div className="pt-6 text-center">
                  <Link to="/" className="inline-block text-[12px] text-foreground/50 hover:text-foreground lowercase font-sans">← back to discovery</Link>
                </div>
              )}
            </article>
          )}
        </main>
      )}



      {/* ====== Floating reading controls ====== */}
      <div className="pointer-events-none fixed inset-x-5 bottom-5 z-30 flex items-center justify-between gap-3">
        {showArticle && bookmark && bookmarkIndex >= 0 && bookmarkOffscreen && (
          <button
            onClick={scrollToBookmark}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2.5 text-[12px] font-medium lowercase text-background shadow-lg shadow-foreground/20 transition-opacity animate-in fade-in slide-in-from-bottom-2 duration-300 hover:opacity-90"
            aria-label="jump to bookmark"
          >
            <BookmarkCheck className="size-3.5 text-accent" />
            jump to drop {bookmarkIndex + 1}
          </button>
        )}
        <Button
          variant="outline"
          size="icon"
          aria-label="Open The Lounge"
          title="The Lounge"
          onClick={() => openLounge(null)}
          className="pointer-events-auto ml-auto size-11 shrink-0 rounded-full border-foreground/10 bg-background/95 shadow-lg shadow-foreground/10 backdrop-blur-sm transition-transform active:scale-95"
        >
          <MessagesSquare className="size-4" />
        </Button>
      </div>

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
      {rallyOpen && rallyProposal && !isEnded && (
        <RallySlip
          storyId={story.id}
          storyTitle={story.title}
          proposal={rallyProposal}
          previousText={canonical[canonical.length - 1]?.text}
          {...(rallyFrom ? { inviter: rallyFrom } : {})}
          {...(story.closesAt ? { closesAt: story.closesAt } : {})}
          onClose={() => setRallyOpen(false)}
          onReadFromStart={() => { setRallyOpen(false); window.scrollTo({ top: 0, behavior: "instant" }); }}
        />
      )}
      <StoryLoungeDrawer storyId={story.id} title={story.title} branches={canonical} open={loungeOpen} branchId={loungeBranch} onClose={() => setLoungeOpen(false)} onJump={id => { setLoungeOpen(false); setRevealed(id); requestAnimationFrame(() => branchRefs.current[id]?.scrollIntoView({ behavior: "smooth", block: "center" })); }} />
      </div>
    </SoftDissolve>
  );
}

function RevealedBeatPanel({ branch, storyId, poolParentId, onLounge }: { branch: Branch; storyId: string; poolParentId?: string; onLounge: () => void }) {
  const [notesOpen, setNotesOpen] = useState(false);
  const [imagineOpen, setImagineOpen] = useState(false);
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
        <Button type="button" variant="ghost" data-beat-action="lounge" onClick={onLounge} className="h-6 gap-1 rounded-full px-2 py-0 text-[10px] leading-none font-normal text-foreground/60 ring-1 ring-foreground/10 [&_svg]:size-3"><MessagesSquare />lounge</Button>
        {poolParentId && (
          <Button variant="ghost"
            type="button"
            data-beat-action="add-branch"
            aria-expanded={notesOpen}
            onClick={() => setNotesOpen((v) => !v)}
            className={cn(
              "flex h-6 items-center gap-1 px-2 py-0 rounded-full text-[10px] leading-none font-normal lowercase ring-1 [&_svg]:size-3 transition-colors",
              notesOpen
                ? "ring-foreground/20 bg-foreground/[0.04] text-foreground"
                : "ring-foreground/5 text-foreground/45 hover:ring-foreground/20 hover:text-foreground/70",
            )}
          >
            <GitBranch className="size-3" />
            <span>add branch</span>
          </Button>
        )}
        <Button variant="ghost"
          type="button"
          data-beat-action="imagine"
          aria-expanded={imagineOpen}
          onClick={() => setImagineOpen(true)}
          className={cn(
            "flex h-6 items-center gap-1 px-2 py-0 rounded-full text-[10px] leading-none font-normal lowercase ring-1 [&_svg]:size-3 transition-colors",
            imagineOpen
              ? "ring-accent/40 bg-accent/10 text-foreground"
              : "ring-foreground/5 text-foreground/45 hover:ring-foreground/20 hover:text-foreground/70",
          )}
        >
          <Clapperboard className="size-3" />
          <span>producer cut</span>
        </Button>
        <Button variant="ghost"
          type="button"
          data-beat-action="share"
          onClick={shareBeat}
          aria-label="share this drop"
          title="share this drop"
          className="flex h-6 items-center gap-1 px-2 py-0 rounded-full text-[10px] leading-none font-normal lowercase ring-1 [&_svg]:size-3 ring-foreground/5 text-foreground/45 hover:ring-foreground/20 hover:text-foreground/70 transition-colors"
        >
          <Share2 className="size-3" />
          <span>share</span>
        </Button>
        <ReportButton targetType="branch" targetId={branch.id} label className="lowercase ring-1 ring-foreground/5" />
      </span>
      {imagineOpen && (
        <span className="contents" data-beat-action="imagine-box">
          <DropVisuals dialogOnly branchId={branch.id} onClose={() => setImagineOpen(false)} />
        </span>
      )}
      {notesOpen && poolParentId && (
        <span className="block" data-beat-action="add-branch-box">
          <InlineBranchBox storyId={storyId} parentId={poolParentId} onDone={() => setNotesOpen(false)} />
        </span>
      )}
    </span>
  );
}


