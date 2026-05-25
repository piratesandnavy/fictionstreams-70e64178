import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { stories } from "@/lib/mock-stories";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFsUi } from "@/components/fs/FsUiContext";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "fictionstreams — collaborative micro-fiction" },
      { name: "description", content: "discover stories written by everyone, 280 characters at a time." },
      { property: "og:title", content: "fictionstreams" },
      { property: "og:description", content: "collaborative micro-fiction. propose the next beat. vote on what becomes canon." },
    ],
  }),
  component: Discovery,
});

const FILTERS = [
  { id: "all", label: "all" },
  { id: "following", label: "following" },
  { id: "live", label: "live" },
  { id: "ending-soon", label: "ending soon" },
  { id: "new", label: "new" },
  { id: "ended", label: "ended" },
] as const;

type FilterId = (typeof FILTERS)[number]["id"];

function Discovery() {
  const [filter, setFilter] = useState<FilterId>("all");
  const { following } = useFsUi();
  const filtered =
    filter === "all"
      ? stories
      : filter === "following"
        ? stories.filter((s) => following.includes(s.author))
        : stories.filter((s) => s.status === filter);


  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-accent/20">
      <h1 className="sr-only">fictionstreams</h1>
      <header className="sticky top-0 z-20 bg-background/80 backdrop-blur-sm">
        <div className="max-w-[480px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="size-2 rounded-full bg-accent animate-pulse" />
            <span className="text-[11px] tracking-wider text-foreground/50 lowercase">
              fictionstreams
            </span>
          </div>
          <Link
            to="/search"
            className="p-1.5 rounded-full hover:bg-foreground/5 text-foreground/60 hover:text-foreground transition-colors"
            aria-label="search"
          >
            <Search className="size-4" />
          </Link>
        </div>
      </header>

      <main className="max-w-[480px] mx-auto px-6 pt-4 pb-20">
        <section className="mb-8">
          <h2 className="font-serif text-3xl leading-tight lowercase text-pretty">
            collaborative micro-fiction.
          </h2>
          <p className="text-[13px] text-foreground/55 mt-1 lowercase">
            stories written by everyone, 280 characters at a time.
          </p>
        </section>

        <div className="flex gap-1.5 mb-6 overflow-x-auto no-scrollbar -mx-1 px-1">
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

        {filtered.length === 0 ? (
          <div className="py-20 text-center text-[12px] text-foreground/40 lowercase">
            {filter === "following"
              ? "no stories from authors you back yet. open any profile to back them."
              : "nothing here yet."}
          </div>

        ) : (
          <div className="space-y-6">
            {filtered.map((s) => (
              <Link
                key={s.id}
                to="/s/$storyId"
                params={{ storyId: s.id }}
                className="block group"
              >
                <div className={cn("aspect-video w-full rounded-xl bg-gradient-to-br relative overflow-hidden mb-3", s.gradient)}>
                  <div className="absolute inset-0 bg-gradient-to-t from-foreground/20 to-transparent" />
                  {s.status === "live" && (
                    <div className="absolute top-2 left-3 flex items-center gap-1.5 text-[10px] text-background/90 lowercase">
                      <span className="size-1.5 rounded-full bg-accent animate-pulse" />
                      live
                    </div>
                  )}
                  {s.status === "ending-soon" && (
                    <div className="absolute top-2 left-3 text-[10px] text-background/90 lowercase tabular-nums">
                      closes in 1h
                    </div>
                  )}
                  {s.status === "new" && (
                    <div className="absolute top-2 left-3 text-[10px] text-background/90 lowercase">new</div>
                  )}
                  {s.status === "ended" && (
                    <div className="absolute top-2 left-3 text-[10px] text-background/70 lowercase">archived</div>
                  )}
                </div>
                <h3 className="font-serif text-2xl lowercase leading-tight group-hover:opacity-80 transition-opacity">
                  {s.title}
                </h3>
                <p className="text-[12px] text-foreground/55 lowercase mt-0.5">{s.tagline}</p>
                <p className="font-serif text-sm text-foreground/60 italic leading-snug mt-2 line-clamp-2">
                  "{s.currentBeat}"
                </p>
                <div className="flex items-center gap-2 mt-3 text-[10px] text-foreground/40 lowercase tabular-nums">
                  <span>{s.contributors} authors</span>
                  <span>·</span>
                  <span>{s.stakes} ★</span>
                  <span>·</span>
                  <span>{s.seasonsCount} season{s.seasonsCount !== 1 ? "s" : ""}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
