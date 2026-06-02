import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { seasons as defaultSeasons, story as defaultStory, type Season } from "@/lib/mock-story";
import type { Story } from "@/lib/mock-stories";
import { Bookmark, BookmarkCheck, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

function StatusPill({ status }: { status: Season["status"] }) {
  if (status === "live") {
    return (
      <span className="flex items-center gap-1 text-[10px] text-accent lowercase">
        <span className="size-1.5 rounded-full bg-accent animate-pulse" />
        live
      </span>
    );
  }
  if (status === "upcoming") {
    return (
      <span className="text-[10px] text-foreground/40 lowercase border border-dashed border-foreground/20 rounded-full px-1.5 py-px">
        soon
      </span>
    );
  }
  return <span className="text-[10px] text-foreground/30 lowercase">ended</span>;
}

export function SeasonSwitcher({
  activeId,
  onChange,
  story,
}: {
  activeId: string;
  onChange: (id: string) => void;
  story?: Story;
}) {
  const [bookmarked, setBookmarked] = useState(false);
  const [open, setOpen] = useState(false);

  const seasons = story?.seasons ?? defaultSeasons;
  const active = seasons.find((s) => s.id === activeId) ?? seasons[0];
  const isLive = active.status === "live";

  const previewTitle = story?.title ?? defaultStory.title;
  const previewTagline = story?.tagline ?? defaultStory.tagline;
  const previewSeasonsCount = story?.seasonsCount ?? defaultStory.seasonsCount;
  const previewStakes = story?.stakes ?? defaultStory.totalStakes;
  const previewContributors = story?.contributors ?? defaultStory.totalContributors;
  const previewCover = story?.cover;
  const previewGradient = story?.gradient ?? "from-accent/30 via-rose-200/40 to-violet-300/40";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-2 group outline-none">
          <div
            className={cn(
              "size-2 rounded-full",
              isLive ? "bg-accent animate-pulse" : "bg-foreground/20",
            )}
          />
          <span className="text-[11px] tracking-wider text-foreground/40 lowercase group-hover:text-foreground/70 transition-colors">
            season {active.number}: {active.title}
          </span>
          <ChevronDown
            className={cn(
              "size-3 text-foreground/30 transition-transform",
              open && "rotate-180",
            )}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={10}
        className="w-[360px] p-0 bg-background border-foreground/10 shadow-[0_8px_40px_-12px_rgba(0,0,0,0.12)] rounded-xl overflow-hidden"
      >
        <div className="px-4 pt-3 pb-2">
          <span className="text-[10px] tracking-[0.15em] text-foreground/40 lowercase">
            seasons
          </span>
        </div>
        <div className="max-h-[260px] overflow-y-auto px-2 pb-2">
          {seasons.map((s) => {
            const isActive = s.id === activeId;
            return (
              <button
                key={s.id}
                onClick={() => {
                  onChange(s.id);
                  setOpen(false);
                }}
                className={cn(
                  "w-full flex items-center justify-between gap-3 px-2.5 py-2.5 rounded-lg text-left transition-colors hover:bg-foreground/[0.03]",
                  isActive && "bg-foreground/[0.04]",
                )}
              >
                <div className="flex items-baseline gap-2.5 min-w-0">
                  <span className="text-[10px] font-mono text-foreground/35 tabular-nums">
                    s{s.number}
                  </span>
                  <span className="font-serif text-base lowercase truncate text-foreground/90">
                    {s.title}
                  </span>
                  {isActive && <span className="text-[10px] text-accent">★</span>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] text-foreground/35 tabular-nums hidden sm:inline">
                    {s.contributors} · {s.stakes}
                  </span>
                  <StatusPill status={s.status} />
                </div>
              </button>
            );
          })}
        </div>

        <div className="h-px bg-gradient-to-r from-transparent via-foreground/10 to-transparent" />

        <div className="p-4 bg-foreground/[0.015]">
          <div className={cn("aspect-[16/9] w-full rounded-lg bg-gradient-to-br mb-3 relative overflow-hidden ring-1 ring-foreground/5", previewGradient)}>
            {previewCover && (
              <img
                src={previewCover}
                alt=""
                loading="lazy"
                className="absolute inset-0 size-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/55 via-foreground/10 to-transparent" />
            <div className="absolute bottom-2 left-3 text-[10px] tracking-wider text-background/90 lowercase font-mono">
              {previewSeasonsCount} season{previewSeasonsCount !== 1 ? "s" : ""}
            </div>
          </div>
          <h3 className="font-serif text-xl lowercase leading-tight">
            {previewTitle}
          </h3>
          <p className="text-[12px] text-foreground/50 lowercase mt-0.5">
            {previewTagline}
          </p>
          <div className="flex items-center gap-2 mt-2 text-[10px] text-foreground/40 tabular-nums lowercase">
            <span>{previewSeasonsCount} season{previewSeasonsCount !== 1 ? "s" : ""}</span>
            <span>·</span>
            <span>{previewStakes} ★</span>
            <span>·</span>
            <span>{previewContributors} authors</span>
          </div>
          <div className="flex items-center gap-2 mt-3">
            <button
              onClick={() => setBookmarked((b) => !b)}
              className={cn(
                "flex items-center gap-1.5 text-[11px] lowercase px-3 py-1.5 rounded-full ring-1 transition-colors",
                bookmarked
                  ? "ring-accent/40 bg-accent/10 text-foreground"
                  : "ring-foreground/10 text-foreground/60 hover:text-foreground hover:ring-foreground/20",
              )}
            >
              {bookmarked ? (
                <BookmarkCheck className="size-3.5 text-accent" />
              ) : (
                <Bookmark className="size-3.5" />
              )}
              {bookmarked ? "bookmarked" : "bookmark"}
            </button>
            <button className="text-[11px] lowercase text-foreground/50 hover:text-foreground transition-colors px-2 py-1.5">
              read from start →
            </button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
