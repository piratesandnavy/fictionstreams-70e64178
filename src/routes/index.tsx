import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useState, useMemo, useEffect, useRef } from "react";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { type StoryTag, type Story } from "@/lib/mock-stories";
import { listStoriesFn } from "@/lib/stories.functions";
import { listContinueReadingFn } from "@/lib/reader.functions";
import { Search, Flame, Sparkles, BookmarkCheck, PenSquare, BookOpen, Vote, GitBranch, RotateCcw, Users, MessagesSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useFsUi } from "@/components/fs/FsUiContext";
import { CountdownPill } from "@/components/fs/CountdownPill";
import { useBookmark } from "@/lib/use-bookmark";
import { DesktopShell, RailSection } from "@/components/fs/DesktopShell";
import { SoftDissolve } from "@/components/fs/SoftDissolve";
import { useCountdown } from "@/lib/use-countdown";
import { storyParticipation, storyCardStatus, storyCardExcerpt, PARTICIPATION_LABELS, hasOpenVote } from "@/lib/story-participation";
import { takeWalkthroughTurn, WALKTHROUGH_HEAD_SCRIPT } from "@/lib/walkthrough";
import socialPreview from "@/assets/walkthrough/social-preview.jpg.asset.json";
import { getRequestOrigin } from "@/lib/origin.functions";

const storiesQueryOptions = queryOptions({
  queryKey: ["stories"],
  queryFn: () => listStoriesFn(),
});

export const Route = createFileRoute("/")({
  // Same once-only rule for arrivals by in-app navigation.
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    let land = false;
    try {
      land = takeWalkthroughTurn(window.localStorage, navigator.userAgent);
    } catch {
      /* storage blocked: never interrupt */
    }
    if (land) throw redirect({ to: "/how-it-works", replace: true });
  },
  loader: async ({ context }) => {
    const [, origin] = await Promise.all([
      context.queryClient.ensureQueryData(storiesQueryOptions),
      getRequestOrigin(),
    ]);
    return { headlineIndex: Math.floor(Math.random() * HERO_HEADLINES.length), origin };
  },
  head: ({ loaderData }) => {
    const meta: Array<Record<string, string>> = [
      { title: "fictionstreams — collaborative micro-fiction" },
      {
        name: "description",
        content:
          "Discover collaborative micro-fiction. Propose the next drop, stake on the best branches, and vote what becomes canon — 280 characters at a time.",
      },
      { property: "og:title", content: "fictionstreams — collaborative micro-fiction" },
      {
        property: "og:description",
        content:
          "Discover collaborative micro-fiction. Propose the next drop, stake on the best branches, and vote what becomes canon — 280 characters at a time.",
      },
      { property: "og:url", content: "https://fictionstreams.com/" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ];
    if (loaderData) {
      const image = `${loaderData.origin}${socialPreview.url}`;
      meta.push(
        { property: "og:image", content: image },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { name: "twitter:image", content: image },
      );
    }
    return {
      meta,
      links: [{ rel: "canonical", href: "https://fictionstreams.com/" }],
      // First-ever visit: move to the walkthrough before the homepage paints.
      scripts: [{ children: WALKTHROUGH_HEAD_SCRIPT }],
    };
  },
  component: Discovery,
  errorComponent: ({ error }) => (
    <div className="min-h-screen flex items-center justify-center px-6 text-center">
      <p className="text-sm text-foreground/60 lowercase">
        couldn't load stories: {error instanceof Error ? error.message : "unknown error"}
      </p>
    </div>
  ),
});

const HERO_HEADLINES = [
  ["Build by Writing.", "Collect Stars by Reading."],
  ["Write Together.", "Read. Collect Stars."],
  ["Stories Are Better", "Together."],
  ["Every Story Has a", "Star in It."],
  ["Write Stories.", "Discover Worlds. Earn Stars."],
] as const;

const FILTERS = [
  { id: "all", label: "all" },
  { id: "following", label: "following" },
  { id: "live", label: "live" },
  { id: "ending-soon", label: "ending soon" },
  { id: "new", label: "new" },
  { id: "ended", label: "ended" },
] as const;

const TAGS: { id: StoryTag | "any"; label: string }[] = [
  { id: "any", label: "any genre" },
  { id: "noir", label: "noir" },
  { id: "mystery", label: "mystery" },
  { id: "thriller", label: "thriller" },
  { id: "horror", label: "horror" },
  { id: "sci-fi", label: "sci-fi" },
  { id: "fantasy", label: "fantasy" },
  { id: "romance", label: "romance" },
  { id: "comedy", label: "comedy" },
  { id: "drama", label: "drama" },
  { id: "literary", label: "literary" },
  { id: "historical", label: "historical" },
  { id: "adventure", label: "adventure" },
  { id: "young-adult", label: "young-adult" },
  { id: "memoir", label: "memoir" },
  { id: "poetry", label: "poetry" },
];

type FilterId = (typeof FILTERS)[number]["id"];

function parseStakes(s: string): number {
  const n = parseFloat(s);
  return Number.isNaN(n) ? 0 : s.toLowerCase().includes("k") ? n * 1000 : n;
}

function Discovery() {
  const { headlineIndex } = Route.useLoaderData();
  const { data: stories } = useSuspenseQuery(storiesQueryOptions);
  const [filter, setFilter] = useState<FilterId>("all");
  const [tag, setTag] = useState<StoryTag | "any">("any");
  const [mounted, setMounted] = useState(false);
  const { following, user, openSignIn } = useFsUi();

  // closesAt is now() + offset in DB → can drift across SSR/client.
  // Defer rail rendering until after mount to avoid hydration mismatches.
  useEffect(() => setMounted(true), []);

  // Re-checked every 30s so a round that runs out while the page is open leaves "vote now".
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const base = useMemo(() => {
    let list = stories ?? [];
    if (filter === "following") list = list.filter((s) => following.includes(s.author));
    else if (filter !== "all") list = list.filter((s) => s.status === filter);
    if (tag !== "any") list = list.filter((s) => s.tags.includes(tag));
    return list;
  }, [filter, tag, following, stories]);

  // rails
  // "vote now" — only stories whose round clock is still running AND that have a pending option to vote on.
  const closingSoon = useMemo(
    () =>
      [...(stories ?? [])]
        .filter((s) => now > 0 && hasOpenVote(s, now))
        .sort((a, b) => new Date(a.closesAt!).getTime() - new Date(b.closesAt!).getTime())
        .slice(0, 4),
    [stories, now],
  );
  const trending = useMemo(
    () =>
      [...(stories ?? [])]
        .sort((a, b) => parseStakes(b.stakes) - parseStakes(a.stakes))
        .slice(0, 4),
    [stories],
  );
  const forYou = useMemo(() => {
    if (!user || following.length === 0) return [];
    return (stories ?? []).filter((s) => following.includes(s.author)).slice(0, 4);
  }, [user, following, stories]);

  // continue reading: signed-in via server fn; signed-out via local bookmarks
  const continueFn = useServerFn(listContinueReadingFn);
  const continueQ = useQuery({
    queryKey: ["continue-reading", user?.id],
    queryFn: () => continueFn(),
    enabled: !!user && mounted,
    staleTime: 30_000,
  });

  const [localBookmarkIds, setLocalBookmarkIds] = useState<Map<string, string>>(new Map());
  useEffect(() => {
    if (user || typeof window === "undefined") return;
    const m = new Map<string, string>();
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith("fs_bookmark_")) continue;
      try {
        const v = JSON.parse(localStorage.getItem(k) || "null") as {
          branchId: string;
          ts: number;
        } | null;
        if (v?.branchId) m.set(k.slice("fs_bookmark_".length), v.branchId);
      } catch {
        /* noop */
      }
    }
    setLocalBookmarkIds(m);
  }, [user, mounted]);

  const continueReading = useMemo<Array<{ story: Story; branchId: string | null }>>(() => {
    const byId = new Map((stories ?? []).map((s) => [s.id, s]));
    if (user) {
      const items = continueQ.data ?? [];
      return items
        .map((it) => {
          const story = byId.get(it.storyId);
          return story ? { story, branchId: it.branchId } : null;
        })
        .filter((x): x is { story: Story; branchId: string | null } => !!x)
        .slice(0, 8);
    }
    return [...localBookmarkIds.entries()]
      .map(([sid, bid]): { story: Story; branchId: string | null } | null => {
        const story = byId.get(sid);
        return story ? { story, branchId: bid } : null;
      })
      .filter((x): x is { story: Story; branchId: string | null } => !!x)
      .slice(0, 8);
  }, [user, continueQ.data, localBookmarkIds, stories]);

  const showRails = mounted && filter === "all" && tag === "any";

  return (
    <SoftDissolve className="min-h-screen bg-background text-foreground selection:bg-accent/20">
      <h1 className="sr-only">fictionstreams — collaborative micro-fiction</h1>
      <header className="sticky top-0 z-20 bg-background/80 backdrop-blur-sm">
        <div className="max-w-[480px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="size-2 rounded-full bg-accent animate-pulse" />
            <span className="text-[11px] tracking-wider text-foreground/50 lowercase">
              <span className="font-semibold text-foreground/70">fiction</span>streams
            </span>
          </div>
          <div className="flex items-center gap-0.5">
            <Link
              to="/create"
              className="px-2 py-1 rounded-full hover:bg-foreground/5 text-foreground/60 hover:text-foreground transition-colors inline-flex items-center gap-1 text-[11px] lowercase"
              aria-label="start a story"
            >
              <PenSquare className="size-3.5" />
              start a story
            </Link>
            <Link
              to="/search"
              className="p-1.5 rounded-full hover:bg-foreground/5 text-foreground/60 hover:text-foreground transition-colors"
              aria-label="search"
            >
              <Search className="size-4" />
            </Link>
            {user ? (
              <Link
                to="/u/$handle"
                params={{ handle: user.handle.replace(/^@/, "") }}
                className="ml-1 p-0.5 rounded-full hover:ring-2 hover:ring-foreground/15 transition-all"
                aria-label="your profile"
                title="profile"
              >
                <span
                  className={cn(
                    "size-7 rounded-full flex items-center justify-center font-serif text-[13px] text-foreground/80",
                    user.hue || "bg-amber-200",
                  )}
                  aria-hidden
                >
                  {(user.handle?.replace(/^@/, "")[0] ?? "y").toLowerCase()}
                </span>
              </Link>
            ) : (
              <button
                onClick={openSignIn}
                className="h-7 px-3 rounded-full border border-foreground/15 text-[12px] text-foreground/75 hover:text-foreground hover:border-foreground/30 transition-colors"
                aria-label="sign in"
              >
                sign in
              </button>
            )}
          </div>
        </div>
      </header>

      <DesktopShell
        railTopClassName="top-16"
        left={
          <div>
            <RailSection label="filter">
              <div className="flex flex-col gap-1">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFilter(f.id)}
                    className={cn(
                      "text-left px-3 py-1.5 rounded-full text-[12px] lowercase ring-1 transition-colors",
                      filter === f.id
                        ? "bg-foreground text-background ring-foreground"
                        : "ring-foreground/10 text-foreground/55 hover:ring-foreground/30 hover:text-foreground",
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </RailSection>
            <RailSection label="genre">
              <div className="flex flex-col gap-0.5">
                {TAGS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTag(t.id)}
                    className={cn(
                      "text-left px-2.5 py-1 rounded-full text-[11px] lowercase transition-colors",
                      tag === t.id
                        ? "bg-accent/15 text-foreground ring-1 ring-accent/40"
                        : "text-foreground/45 hover:text-foreground/80",
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </RailSection>
          </div>
        }
        right={
          mounted ? (
            <div>
              {closingSoon.length > 0 && (
                <RailSection label="vote now">
                  <RailList stories={closingSoon} voteTarget />
                </RailSection>
              )}
              {trending.length > 0 && (
                <RailSection label="trending">
                  <RailList stories={trending} showReaders />
                </RailSection>
              )}
              {continueReading.length > 0 && (
                <RailSection label="continue reading">
                  <RailList
                    stories={continueReading.map((c) => c.story)}
                    bookmarkBranchById={Object.fromEntries(
                      continueReading
                        .filter((c) => c.branchId)
                        .map((c) => [c.story.id, c.branchId as string]),
                    )}
                  />
                </RailSection>
              )}
              {forYou.length > 0 && (
                <RailSection label="for you">
                  <RailList stories={forYou} />
                </RailSection>
              )}
            </div>
          ) : null
        }
        center={
          <main className="max-w-[480px] mx-auto px-6 pt-4 pb-20">
            <section className="mb-8">
              <HeroHeadline index={headlineIndex} />
              <p className="font-serif text-[22px] text-foreground/65 mt-4 lowercase tracking-wide inline-flex items-center gap-2 flex-wrap">
                collaborative
                <span
                  className="size-2 rounded-full bg-accent animate-pulse inline-block"
                  aria-hidden
                />
                <em className="italic">live</em> micro-fiction.
              </p>
              <p className="text-[13px] text-foreground/45 mt-1.5 lowercase">
                stories written by everyone, and watched by everyone.
              </p>
            </section>

            {/* rails (mobile/tablet only; desktop surfaces these in the right rail) */}
            {showRails && (
              <div className="space-y-7 mb-8 lg:hidden">
                {closingSoon.length > 0 && (
                  <Rail
                    icon={
                      <span
                        className="size-2 rounded-full bg-accent animate-pulse inline-block"
                        aria-hidden
                      />
                    }
                    label="vote now"
                    stories={closingSoon}
                    voteTarget
                  />
                )}
                <Rail icon={<Flame className="size-3" />} label="trending" stories={trending} />
                {continueReading.length > 0 && (
                  <Rail
                    icon={<BookmarkCheck className="size-3" />}
                    label="continue reading"
                    stories={continueReading.map((c) => c.story)}
                    bookmarkBranchById={Object.fromEntries(
                      continueReading
                        .filter((c) => c.branchId)
                        .map((c) => [c.story.id, c.branchId as string]),
                    )}
                  />
                )}
                {forYou.length > 0 && (
                  <Rail icon={<Sparkles className="size-3" />} label="for you" stories={forYou} />
                )}
              </div>
            )}

            <div className="sticky top-[60px] z-10 -mx-6 px-6 pt-2 pb-2 -mt-2 mb-4 bg-background/85 backdrop-blur-sm lg:hidden">
              <div className="flex gap-1.5 mb-3 overflow-x-auto no-scrollbar -mx-1 px-1">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFilter(f.id)}
                    className={cn(
                      "shrink-0 px-3 py-1.5 rounded-full text-[11px] lowercase ring-1 transition-colors",
                      filter === f.id
                        ? "bg-foreground text-background ring-foreground"
                        : "ring-foreground/10 text-foreground/55 hover:ring-foreground/30 hover:text-foreground",
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
                {TAGS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTag(t.id)}
                    className={cn(
                      "shrink-0 px-2.5 py-1 rounded-full text-[10px] lowercase transition-colors",
                      tag === t.id
                        ? "bg-accent/15 text-foreground ring-1 ring-accent/40"
                        : "text-foreground/45 hover:text-foreground/80",
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {base.length === 0 ? (
              <div className="py-20 text-center text-[12px] text-foreground/40 lowercase">
                {filter === "following"
                  ? "no stories from authors you back yet. open any profile to back them."
                  : "nothing here yet."}
              </div>
            ) : (
              <div className="space-y-6">
                {base.map((s) => (
                  <StoryCard key={s.id} s={s} savedBranchId={user ? continueQ.data?.find((item) => item.storyId === s.id)?.branchId ?? null : undefined} />
                ))}
              </div>
            )}
          </main>
        }
      />
    </SoftDissolve>
  );
}

function HeroHeadline({ index }: { index: number }) {
  const headline = HERO_HEADLINES[index] ?? HERO_HEADLINES[0];

  return (
    <h2 className="font-serif italic text-[46px] sm:text-[56px] leading-[1.05] tracking-tight text-foreground text-balance">
      {headline.map((line, lineIndex) => (
        <span key={line} className={cn("block", lineIndex > 0 && "text-foreground/85")}>
          {line}
        </span>
      ))}
    </h2>
  );
}

function RailList({
  stories,
  voteTarget,
  bookmarkBranchById,
  showReaders,
}: {
  stories: Story[];
  voteTarget?: boolean;
  bookmarkBranchById?: Record<string, string>;
  showReaders?: boolean;
}) {
  return (
    <div className="space-y-2">
      {stories.map((s) => {
        const bookmarkBranch = bookmarkBranchById?.[s.id];
        const canonical = s.canonical ?? [];
        const bookmarkIdx = bookmarkBranch
          ? canonical.findIndex((b) => b.id === bookmarkBranch)
          : -1;
        const linkProps = voteTarget
          ? { to: "/s/$storyId/read" as const, params: { storyId: s.id }, hash: "pending" as const, resetScroll: false, hashScrollIntoView: false }
          : { to: "/s/$storyId" as const, params: { storyId: s.id } };
        return (
          <Link
            key={s.id}
            {...linkProps}
            className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-foreground/[0.03] transition-colors group"
          >
            <div
              className={cn(
                "size-10 rounded-md bg-gradient-to-br shrink-0 ring-1 ring-foreground/5 overflow-hidden",
                s.gradient,
              )}
            >
              <img src={s.cover} alt="" loading="lazy" className="size-full object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-serif text-[13px] leading-tight line-clamp-2 text-foreground/85 group-hover:text-foreground">
                {s.title}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-foreground/45 lowercase tabular-nums">
                {voteTarget && s.closesAt ? (
                  <CountdownPill closesAt={s.closesAt} />
                ) : bookmarkIdx >= 0 ? (
                  <span className="inline-flex items-center gap-0.5 text-accent">
                    <BookmarkCheck className="size-3" />
                    {bookmarkIdx + 1}/{canonical.length}
                  </span>
                ) : bookmarkBranch ? (
                  <span className="inline-flex items-center gap-0.5 text-accent">
                    <BookmarkCheck className="size-3" />
                    reading
                  </span>
                ) : showReaders ? (
                  <ReaderCount count={s.readersCount ?? 0} />
                ) : (
                  <span>{s.stakes} ★</span>
                )}
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

function StoryCard({ s, savedBranchId }: { s: Story; savedBranchId?: string | null | undefined }) {
  const canonical = s.canonical ?? [];
  const { bookmark } = useBookmark(s.id);
  const branchId = savedBranchId === undefined ? bookmark?.branchId : savedBranchId;
  const bookmarkIdx = branchId ? canonical.findIndex((b) => b.id === branchId) : -1;
  const [flipped, setFlipped] = useState(false);
  const participationRef = useRef<HTMLAnchorElement>(null);
  const cueRef = useRef<Animation | null>(null);

  useEffect(() => () => cueRef.current?.cancel(), []);

  function cueParticipation() {
    const action = participationRef.current;
    if (!action) return;
    cueRef.current?.cancel();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clearRing = "0 0 0 0 color-mix(in oklab, var(--accent) 0%, transparent)";
    const warmRing = "0 0 0 4px color-mix(in oklab, var(--accent) 40%, transparent)";
    cueRef.current = action.animate(
      reducedMotion
        ? [{ boxShadow: warmRing }, { boxShadow: warmRing }, { boxShadow: clearRing }]
        : [
            { transform: "translateY(0)", boxShadow: clearRing, offset: 0 },
            { transform: "translateY(-7px)", boxShadow: warmRing, offset: 0.3 },
            { transform: "translateY(2px)", boxShadow: warmRing, offset: 0.6 },
            { transform: "translateY(-2px)", boxShadow: clearRing, offset: 0.8 },
            { transform: "translateY(0)", boxShadow: clearRing, offset: 1 },
          ],
      { duration: 600, easing: "ease-in-out" },
    );
  }

  const beatNum = canonical.length;
  const excerpt = storyCardExcerpt(canonical, branchId);
  const writers = [...new Set([s.author, ...canonical.map((b) => b.author), ...(s.proposals ?? []).map((p) => p.author)])].filter(Boolean);
  const proposalCount = s.proposals?.length ?? 0;
  const completed = s.status === "ended" || !!s.archived;
  const countdown = useCountdown(s.closesAt ?? "");
  const participation = storyParticipation(completed, proposalCount, countdown.phase);
  const status = storyCardStatus({ completed, dropCount: beatNum, proposalCount, phase: countdown.phase, countdownLabel: countdown.label });
  const ParticipationIcon = participation === "lounge" ? MessagesSquare : participation === "vote" ? Vote : GitBranch;

  return (
    <div className="block group">
      <div className="relative mb-3 aspect-[4/5] w-full [perspective:1200px]">
        <div
          className={cn(
            "relative size-full transition-transform duration-500 motion-reduce:transition-none [transform-style:preserve-3d]",
            flipped && "[transform:rotateY(180deg)]",
          )}
        >
          <button
            type="button"
            onClick={() => setFlipped(true)}
            aria-label={`show ${bookmarkIdx >= 0 ? "last read" : "opening"} drop of ${s.title}`}
            aria-hidden={flipped}
            tabIndex={flipped ? -1 : 0}
            className={cn(
              "absolute inset-0 block text-left rounded-xl bg-gradient-to-br overflow-hidden ring-1 ring-foreground/5 [backface-visibility:hidden]",
              s.gradient,
            )}
          >
            <img
              src={s.cover}
              alt=""
              loading="lazy"
              className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 via-foreground/20 to-foreground/20" />
            <div className="absolute right-3 top-2.5 flex items-start justify-end">
              {bookmarkIdx >= 0 && (
                <span
                  data-testid="card-bookmark"
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-foreground/60 px-2.5 py-1 text-[11px] font-medium leading-none tabular-nums text-background backdrop-blur-sm"
                >
                  <BookmarkCheck className="size-3 text-accent" aria-hidden />
                  Drop {bookmarkIdx + 1}/{canonical.length}
                </span>
              )}
            </div>
            <div data-testid="card-text" className="absolute bottom-3 left-3 right-3 space-y-1.5">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2 text-background drop-shadow-sm">
                <h3 className="min-w-0 truncate font-serif text-[22px] leading-[1.05] group-hover:opacity-95 transition-opacity">
                  {s.title}
                </h3>
                <span data-testid="card-byline" className="max-w-[110px] truncate text-[11px] text-background/80">
                  by {s.author.replace(/^@/, "")}
                </span>
              </div>
              <p className="text-[12px] text-background/80 line-clamp-1 drop-shadow-sm">
                {s.tagline}
              </p>
              <div data-testid="card-meta" className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-[11px] text-background/80 tabular-nums drop-shadow-sm">
                <span data-testid="card-status" className={cn("inline-flex shrink-0 items-center gap-1.5 font-medium", status.tone === "urgent" && "text-accent")}>
                  {status.tone !== "quiet" && (
                    <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full bg-accent", (status.tone === "live" || status.tone === "urgent") && "animate-pulse")} />
                  )}
                  <span>{status.label}</span>
                </span>
                {s.tags[0] && <span className="min-w-0 truncate">· <span className="capitalize">{s.tags[0]}</span></span>}
              </div>
            </div>
          </button>

          <div
            aria-hidden={!flipped}
            data-testid="story-card-back"
            className="absolute inset-0 rounded-xl bg-card ring-1 ring-foreground/10 overflow-hidden flex flex-col [backface-visibility:hidden] [transform:rotateY(180deg)]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border bg-secondary/70 px-4 py-3">
              <button
                type="button"
                tabIndex={flipped ? 0 : -1}
                title={`Highlight ${PARTICIPATION_LABELS[participation]}`}
                onClick={(event) => {
                  event.stopPropagation();
                  cueParticipation();
                }}
                className="flex min-w-0 min-h-8 flex-wrap items-center gap-x-2 gap-y-1 rounded-sm text-left text-[10px] font-medium uppercase text-foreground/70 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
              >
                <span className={cn("size-1.5 shrink-0 rounded-full", completed ? "bg-muted-foreground" : "bg-accent")} />
                <span>{completed ? "Story complete" : proposalCount > 0 ? "Next drop in play" : "Open for ideas"}</span>
                {!completed && proposalCount > 0 && s.closesAt && countdown.phase !== "pending" && (
                  <span className="text-muted-foreground normal-case tabular-nums">
                    · {countdown.phase === "closed" ? "awaiting votes" : `${countdown.label} left`}
                  </span>
                )}
              </button>
              <Button variant="ghost" size="icon" onClick={() => setFlipped(false)} className="size-6 shrink-0 text-muted-foreground" tabIndex={flipped ? 0 : -1} aria-label="flip back to cover" title="Back to cover">
                <RotateCcw className="size-3.5" />
              </Button>
            </div>
            <div className="flex items-center gap-3 px-5 pt-4">
              <img src={s.cover} alt="" loading="lazy" className="h-12 w-9 shrink-0 rounded-sm object-cover" />
              <div className="min-w-0">
                <h3 className="font-serif text-[23px] leading-tight text-foreground line-clamp-2">{s.title}</h3>
                <span className="mt-1 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <GitBranch className="size-3 shrink-0" />
                  {completed ? `${beatNum} ${beatNum === 1 ? "drop" : "drops"}` : proposalCount > 0 ? `${proposalCount} ${proposalCount === 1 ? "proposal" : "proposals"} competing` : "The next move is yours"}
                </span>
              </div>
            </div>
            <Button
              asChild
              variant="ghost"
              className="h-auto min-h-0 flex-1 flex-col items-start justify-center gap-2 overflow-hidden whitespace-normal rounded-none px-5 py-4 text-left font-normal hover:bg-transparent hover:text-foreground"
            >
              <Link to="/s/$storyId/read" params={{ storyId: s.id }} search={excerpt.drop ? { beat: excerpt.drop.id } : {}} resetScroll={false} hashScrollIntoView={false} tabIndex={flipped ? 0 : -1} aria-label={`Read ${excerpt.label.toLowerCase()} of ${s.title}`}>
                <span className="shrink-0 text-[10px] uppercase text-muted-foreground">{excerpt.label}</span>
                <span className="min-h-0 font-book italic text-[19px] sm:text-[21px] text-foreground leading-[1.45] line-clamp-5">“{excerpt.drop?.text || s.tagline}”</span>
                {excerpt.drop?.author && <span className="shrink-0 max-w-full truncate text-[11px] text-muted-foreground">— written by {excerpt.drop.author}</span>}
              </Link>
            </Button>
            <div className="mx-4 flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border pt-3 pb-1 text-[10px] text-muted-foreground">
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex -space-x-1.5" aria-label="Story writers">
                  {writers.slice(0, 3).map((handle) => (
                    <span key={handle} title={handle} className="flex size-6 items-center justify-center rounded-full border-2 border-card bg-secondary font-serif text-[12px] text-foreground">
                      {handle.replace(/^@/, "").charAt(0)}
                    </span>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1"><Users className="size-3" />{writers.length} {writers.length === 1 ? "writer" : "writers"}</span>
              </div>
              <ReaderCount count={s.readersCount ?? 0} />
            </div>
            <div
              className="grid shrink-0 grid-cols-2 gap-2 px-4 pb-4 pt-2"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                asChild
                className="h-auto min-h-12 min-w-0 gap-1.5 px-2 py-2 text-xs whitespace-normal leading-snug"
              >
                <Link
                  to="/s/$storyId/read"
                  resetScroll={false}
                  hashScrollIntoView={false}
                  params={{ storyId: s.id }}
                  search={excerpt.drop ? { beat: excerpt.drop.id } : {}}
                  tabIndex={flipped ? 0 : -1}
                >
                  <BookOpen className="size-3.5 shrink-0" />
                  <span>Continue reading</span>
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-auto min-h-12 min-w-0 gap-1.5 px-2 py-2 text-xs whitespace-normal leading-snug"
              >
                <Link
                  to="/s/$storyId/read"
                  resetScroll={false}
                  hashScrollIntoView={false}
                  params={{ storyId: s.id }}
                  hash={participation === "lounge" ? "" : "pending"}
                  search={participation === "lounge" ? { lounge: true } : {}}
                  tabIndex={flipped ? 0 : -1}
                  ref={participationRef}
                >
                  <ParticipationIcon className="size-3.5 shrink-0" />
                  <span>{PARTICIPATION_LABELS[participation]}</span>
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function isUrgent(closesAt?: string): boolean {
  if (!closesAt) return false;
  const ms = new Date(closesAt).getTime() - Date.now();
  return ms > 0 && ms < 3600_000;
}

function ReaderCount({ count }: { count: number }) {
  return (
    <span
      className="inline-flex items-center gap-1 tabular-nums"
      aria-label={`${count} ${count === 1 ? "reader" : "readers"}`}
    >
      <BookOpen className="size-3 shrink-0" aria-hidden="true" />
      {new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(
        count,
      )}{" "}
      {count === 1 ? "reader" : "readers"}
    </span>
  );
}

function Rail({
  icon,
  label,
  stories: items,
  voteTarget = false,
  bookmarkBranchById,
}: {
  icon: React.ReactNode;
  label: string;
  stories: Story[];
  voteTarget?: boolean;
  bookmarkBranchById?: Record<string, string>;
}) {
  if (items.length === 0) return null;
  const anyUrgent = items.some((s) => s.status !== "ended" && isUrgent(s.closesAt));
  return (
    <section>
      <div
        className={cn(
          "flex items-center gap-1.5 text-[10px] tracking-widest uppercase mb-2.5",
          label === "trending"
            ? "text-destructive font-semibold"
            : anyUrgent
              ? "text-accent"
              : "text-foreground/45",
        )}
      >
        {icon}
        {label}
      </div>
      <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-6 px-6 pb-1">
        {items.map((s) => {
          const linkProps = voteTarget
            ? { to: "/s/$storyId/read" as const, params: { storyId: s.id }, hash: "pending", resetScroll: false, hashScrollIntoView: false }
            : { to: "/s/$storyId" as const, params: { storyId: s.id } };
          const urgent = s.status !== "ended" && isUrgent(s.closesAt);
          return (
            <Link key={s.id} {...linkProps} className="shrink-0 w-[180px] group">
              <div
                className={cn(
                  "aspect-[3/4] w-full rounded-xl bg-gradient-to-br relative overflow-hidden mb-2 ring-1 transition-shadow",
                  urgent ? "ring-accent/60 animate-urgent-ring" : "ring-foreground/5",
                  s.gradient,
                )}
              >
                <img
                  src={s.cover}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-transparent to-transparent" />
                {s.closesAt && s.status !== "ended" && (
                  <div className="absolute top-2 right-2">
                    <CountdownPill closesAt={s.closesAt} variant="urgent" />
                  </div>
                )}
                {label === "trending" && (
                  <div className="absolute bottom-14 left-2 max-w-[calc(100%-1rem)] rounded-full bg-foreground/80 text-background backdrop-blur-sm px-2 py-1 text-[10px]">
                    <ReaderCount count={s.readersCount ?? 0} />
                  </div>
                )}
                {bookmarkBranchById?.[s.id] &&
                  (() => {
                    const canon = s.canonical ?? [];
                    const idx = canon.findIndex((b) => b.id === bookmarkBranchById[s.id]);
                    return (
                      <div className="absolute top-2 left-2 flex items-center gap-1 text-[10px] text-background/95 lowercase bg-accent/80 backdrop-blur-sm px-2 py-0.5 rounded-full">
                        <BookmarkCheck className="size-3" />
                        {idx >= 0 ? `${idx + 1}/${canon.length}` : "reading"}
                      </div>
                    );
                  })()}
                <div className="absolute bottom-2 left-2 right-2">
                  <div className="font-serif text-[15px] leading-tight text-background drop-shadow-sm line-clamp-2 group-hover:opacity-95 transition-opacity">
                    {s.title}
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-foreground/45 line-clamp-2 leading-snug">
                {s.tagline}
              </p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
