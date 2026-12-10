import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo, useEffect } from "react";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { type StoryTag, type Story } from "@/lib/mock-stories";
import { listStoriesFn } from "@/lib/stories.functions";
import { listContinueReadingFn } from "@/lib/reader.functions";
import { Search, Flame, Clock, Sparkles, BookmarkCheck, PenSquare, LogIn, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFsUi } from "@/components/fs/FsUiContext";
import { CountdownPill } from "@/components/fs/CountdownPill";
import { useBookmark } from "@/lib/use-bookmark";
import { DesktopShell, RailSection } from "@/components/fs/DesktopShell";
import { SoftDissolve } from "@/components/fs/SoftDissolve";



const storiesQueryOptions = queryOptions({
  queryKey: ["stories"],
  queryFn: () => listStoriesFn(),
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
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
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://fictionstreams.com/" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storiesQueryOptions),
  component: Discovery,
  errorComponent: ({ error }) => (
    <div className="min-h-screen flex items-center justify-center px-6 text-center">
      <p className="text-sm text-foreground/60 lowercase">couldn't load stories: {error instanceof Error ? error.message : "unknown error"}</p>
    </div>
  ),
});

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
  const { data: stories } = useSuspenseQuery(storiesQueryOptions);
  const [filter, setFilter] = useState<FilterId>("all");
  const [tag, setTag] = useState<StoryTag | "any">("any");
  const [mounted, setMounted] = useState(false);
  const { following, user, openSignIn } = useFsUi();

  // closesAt is now() + offset in DB → can drift across SSR/client.
  // Defer rail rendering until after mount to avoid hydration mismatches.
  useEffect(() => setMounted(true), []);

  const base = useMemo(() => {
    let list = stories ?? [];
    if (filter === "following") list = list.filter((s) => following.includes(s.author));
    else if (filter !== "all") list = list.filter((s) => s.status === filter);
    if (tag !== "any") list = list.filter((s) => s.tags.includes(tag));
    return list;
  }, [filter, tag, following, stories]);

  // rails
  // "vote now" — only stories with an open round AND at least one pending option to vote on.
  const closingSoon = useMemo(
    () =>
      [...(stories ?? [])]
        .filter((s) => s.closesAt && s.status !== "ended" && (s.proposals?.length ?? 0) > 0)
        .sort((a, b) => new Date(a.closesAt!).getTime() - new Date(b.closesAt!).getTime())
        .slice(0, 4),
    [stories],
  );
  const trending = useMemo(
    () => [...(stories ?? [])].sort((a, b) => parseStakes(b.stakes) - parseStakes(a.stakes)).slice(0, 4),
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
        const v = JSON.parse(localStorage.getItem(k) || "null") as { branchId: string; ts: number } | null;
        if (v?.branchId) m.set(k.slice("fs_bookmark_".length), v.branchId);
      } catch {/* noop */}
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
              <h2 className="font-serif italic text-[46px] sm:text-[56px] leading-[1.05] tracking-tight text-foreground text-balance">
                Build by Writing.
                <br />
                <span className="text-foreground/85">Earn from Viewing.</span>
              </h2>
              <p className="font-serif text-[22px] text-foreground/65 mt-5 lowercase tracking-wide inline-flex items-center gap-2 flex-wrap">
                collaborative
                <span className="size-2 rounded-full bg-accent animate-pulse inline-block" aria-hidden />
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
                    icon={<span className="size-2 rounded-full bg-accent animate-pulse inline-block" aria-hidden />}
                    label="vote now"
                    stories={closingSoon}
                    voteTarget
                  />
                )}
                <Rail
                  icon={<Flame className="size-3" />}
                  label="trending"
                  stories={trending}
                />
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
                  <Rail
                    icon={<Sparkles className="size-3" />}
                    label="for you"
                    stories={forYou}
                  />
                )}
              </div>
            )}

            <div className="flex gap-1.5 mb-3 overflow-x-auto no-scrollbar -mx-1 px-1 lg:hidden">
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

            <div className="flex gap-1.5 mb-6 overflow-x-auto no-scrollbar -mx-1 px-1 lg:hidden">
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

            {base.length === 0 ? (
              <div className="py-20 text-center text-[12px] text-foreground/40 lowercase">
                {filter === "following"
                  ? "no stories from authors you back yet. open any profile to back them."
                  : "nothing here yet."}
              </div>
            ) : (
              <div className="space-y-6">
                {base.map((s, i) => (
                  <StoryCard key={s.id} s={s} variant={(i % 3) as 0 | 1 | 2} />
                ))}
              </div>
            )}
          </main>
        }
      />
    </SoftDissolve>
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
          ? { to: "/s/$storyId/read" as const, params: { storyId: s.id }, hash: "pending" as const }
          : { to: "/s/$storyId" as const, params: { storyId: s.id } };
        return (
          <Link
            key={s.id}
            {...linkProps}
            className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-foreground/[0.03] transition-colors group"
          >
            <div className={cn("size-10 rounded-md bg-gradient-to-br shrink-0 ring-1 ring-foreground/5 overflow-hidden", s.gradient)}>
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

function StoryCard({ s, variant = 0 }: { s: Story; variant?: 0 | 1 | 2 }) {
  const canonical = s.canonical ?? [];
  const { bookmark } = useBookmark(s.id);
  const bookmarkIdx = bookmark
    ? canonical.findIndex((b) => b.id === bookmark.branchId)
    : -1;
  const [flipped, setFlipped] = useState(false);

  const beatNum = canonical.length;
  const beatNumPadded = String(beatNum).padStart(2, "0");

  return (
    <div className="block group">
      <div className="relative mb-3 aspect-[4/5] w-full [perspective:1200px]">
      <div
        className={cn(
          "relative size-full transition-transform duration-500 [transform-style:preserve-3d]",
          flipped && "[transform:rotateY(180deg)]",
        )}
      >
      <button
        type="button"
        onClick={() => setFlipped(true)}
        aria-label={`show latest drop of ${s.title}`}
        aria-hidden={flipped}
        tabIndex={flipped ? -1 : 0}
        className={cn("absolute inset-0 block text-left rounded-xl bg-gradient-to-br overflow-hidden ring-1 ring-foreground/5 [backface-visibility:hidden]", s.gradient)}
      >
        <img
          src={s.cover}
          alt=""
          loading="lazy"
          className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 via-foreground/20 to-foreground/20" />
        {s.status === "live" && (
          <div className="absolute top-2.5 left-3 flex items-center gap-1.5 text-[10px] text-background/95 lowercase bg-foreground/40 backdrop-blur-sm px-2 py-0.5 rounded-full">
            <span className="size-1.5 rounded-full bg-accent animate-pulse" />
            live
          </div>
        )}
        {s.status === "ending-soon" && (
          <div className="absolute top-2.5 left-3 text-[10px] text-background/95 lowercase tabular-nums bg-foreground/40 backdrop-blur-sm px-2 py-0.5 rounded-full">
            closes in 1h
          </div>
        )}
        {s.status === "new" && (
          <div className="absolute top-2.5 left-3 text-[10px] text-background/95 lowercase bg-foreground/40 backdrop-blur-sm px-2 py-0.5 rounded-full">new</div>
        )}
        {s.status === "ended" && (
          <div className="absolute top-2.5 left-3 text-[10px] text-background/80 lowercase bg-foreground/40 backdrop-blur-sm px-2 py-0.5 rounded-full">archived</div>
        )}
        {bookmarkIdx >= 0 && (
          <div className="absolute top-2.5 right-3 flex items-center gap-1 text-[10px] text-background/95 lowercase bg-accent/80 backdrop-blur-sm px-2 py-0.5 rounded-full">
            <BookmarkCheck className="size-3" />
            {bookmarkIdx + 1}/{canonical.length}
          </div>
        )}
        <div className="absolute bottom-3 left-3 right-3 space-y-1.5">
          <h3 className="font-serif text-[22px] leading-[1.05] text-background drop-shadow-sm line-clamp-2 group-hover:opacity-95 transition-opacity">
            {s.title}
          </h3>
          <p className="text-[11px] text-background/75 line-clamp-1 drop-shadow-sm">
            {s.tagline}
          </p>
          <div className="flex items-center gap-2 text-[10px] text-background/80 lowercase tabular-nums flex-wrap">
            <span>{s.contributors} authors</span>
            <span>·</span>
            <span>{s.stakes} ★</span>
            <span>·</span>
            <span>{s.seasonsCount} season{s.seasonsCount !== 1 ? "s" : ""}</span>
            {bookmarkIdx >= 0 && (
              <>
                <span>·</span>
                <span className="text-accent">reading · {bookmarkIdx + 1}/{canonical.length}</span>
              </>
            )}
            {s.tags.slice(0, 2).map((t) => (
              <span key={t} className="px-1.5 py-0.5 rounded-full bg-background/15 text-background/85">
                {t}
              </span>
            ))}
          </div>
        </div>
      </button>

      <div
        aria-hidden={!flipped}
        className="absolute inset-0 rounded-xl bg-card ring-1 ring-foreground/10 overflow-hidden flex flex-col [backface-visibility:hidden] [transform:rotateY(180deg)]"
      >
        <button
          type="button"
          onClick={() => setFlipped(false)}
          tabIndex={flipped ? 0 : -1}
          aria-label="flip back to cover"
          className="flex-1 min-h-0 text-left px-5 pt-5 pb-3 flex flex-col"
        >
          <div className="text-[9px] tracking-widest uppercase text-foreground/40 mb-1">
            latest drop{beatNum > 0 ? ` · ${beatNumPadded}` : ""}
          </div>
          <div className="font-serif text-[17px] leading-tight text-foreground/90 mb-3 line-clamp-1">{s.title}</div>
          <p className="font-serif italic text-[16px] text-foreground/80 leading-relaxed overflow-hidden">
            “{s.currentBeat || "no drops yet"}”
          </p>
        </button>
        <div className="grid grid-cols-2 gap-2 px-4 pb-4 pt-2">
          <Link
            to="/s/$storyId/read"
            params={{ storyId: s.id }}
            tabIndex={flipped ? 0 : -1}
            className="inline-flex items-center justify-center rounded-full ring-1 ring-foreground/20 px-4 py-2 text-[12px] lowercase hover:bg-foreground/5"
          >
            read
          </Link>
          <Link
            to="/s/$storyId/read"
            params={{ storyId: s.id }}
            hash="pending"
            tabIndex={flipped ? 0 : -1}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-foreground text-background px-4 py-2 text-[12px] lowercase hover:opacity-90"
          >
            <span className="size-1.5 rounded-full bg-accent" aria-hidden />
            vote
          </Link>
        </div>
      </div>
      </div>
      </div>

      {/* latest drop — three variants */}
      {variant === 0 && (
        <div className="border-l border-foreground/15 pl-3 mt-1">
          <div className="text-[9px] tracking-widest uppercase text-foreground/40 mb-1">
            latest drop
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <p className="min-w-0 font-serif italic text-[13px] text-foreground/70 leading-snug line-clamp-2">
              “{s.currentBeat}”
            </p>
            <VoteLink storyId={s.id} />
          </div>
        </div>
      )}

      {variant === 1 && (
        <div className="mt-1 rounded-2xl rounded-tl-sm bg-foreground/[0.04] ring-1 ring-foreground/10 px-3 py-2">
          <p className="font-serif italic text-[13px] text-foreground/75 leading-snug line-clamp-2">
            “{s.currentBeat}”
          </p>
          {beatNum > 0 && (
            <div className="text-[10px] text-foreground/40 lowercase mt-1 tabular-nums">
              drop {beatNum}
            </div>
          )}
          <div className="flex justify-end mt-1"><VoteLink storyId={s.id} /></div>
        </div>
      )}

      {variant === 2 && (
        <div className="mt-1 border-y border-foreground/10 py-2 flex gap-2 items-baseline">
          {beatNum > 0 && (
            <span className="font-mono text-[9px] tracking-wider text-foreground/35 shrink-0">
              DROP {beatNumPadded} /
            </span>
          )}
          <p className="font-serif italic text-[13px] text-foreground/75 leading-snug line-clamp-2">
            “{s.currentBeat}”
            <span className="inline-block w-[1px] h-[0.9em] bg-foreground/40 ml-0.5 align-middle animate-pulse" />
          </p>
          <VoteLink storyId={s.id} className="ml-auto self-center" />
        </div>
      )}
    </div>
  );
}

function VoteLink({ storyId, className }: { storyId: string; className?: string }) {
  return (
    <Link
      to="/s/$storyId/read"
      params={{ storyId }}
      hash="pending"
      className={cn(
        "shrink-0 inline-flex items-center gap-1.5 rounded-full bg-foreground text-background px-3.5 py-1.5 text-[11px] lowercase hover:opacity-90 transition-opacity",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-accent" aria-hidden />
      vote
    </Link>
  );
}


function isUrgent(closesAt?: string): boolean {
  if (!closesAt) return false;
  const ms = new Date(closesAt).getTime() - Date.now();
  return ms > 0 && ms < 3600_000;
}

function ReaderCount({ count }: { count: number }) {
  return <span className="inline-flex items-center gap-1 tabular-nums" aria-label={`${count} ${count === 1 ? "reader" : "readers"}`}><BookOpen className="size-3 shrink-0" aria-hidden="true" />{new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(count)} {count === 1 ? "reader" : "readers"}</span>;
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
            : anyUrgent ? "text-accent" : "text-foreground/45",
        )}
      >
        {icon}
        {label}
      </div>
      <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-6 px-6 pb-1">
        {items.map((s) => {
          const linkProps = voteTarget
            ? { to: "/s/$storyId/read" as const, params: { storyId: s.id }, hash: "pending" }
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
                {bookmarkBranchById?.[s.id] && (() => {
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
