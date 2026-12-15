import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Compass, MoreHorizontal, PenLine, Users } from "lucide-react";
import { CountdownPill } from "@/components/fs/CountdownPill";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { ProfileStory } from "@/lib/profile-hub.server";

function statusLabel(story: ProfileStory) {
  if (story.archived) return "Archived";
  if (story.status === "ended") return "Completed";
  if (story.status === "upcoming") return "Opening soon";
  return "Live serial";
}

function progressFor(story: ProfileStory) {
  if (!story.lastBranch || !story.canonDrops || !story.readDrops) return 0;
  return Math.max(4, Math.min(100, (story.readDrops / story.canonDrops) * 100));
}

export function ProfileShelf({
  stories,
  reading = false,
  own = false,
  onCover,
  onArchive,
  busy = false,
}: {
  stories: ProfileStory[];
  reading?: boolean;
  own?: boolean;
  onCover?: (id: string) => void;
  onArchive?: (story: ProfileStory) => void;
  busy?: boolean;
}) {
  if (!stories.length) {
    return (
      <div className="border border-dashed border-border bg-secondary/35 px-6 py-12 text-center sm:py-16">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-background shadow-xs">
          {reading ? (
            <Compass className="size-5 text-muted-foreground" />
          ) : (
            <PenLine className="size-5 text-muted-foreground" />
          )}
        </div>
        <h3 className="mt-5 font-serif text-3xl">
          {reading
            ? "Your next story is waiting"
            : own
              ? "Begin your first stream"
              : "No stories on this shelf yet"}
        </h3>
        <p className="mx-auto mt-2 max-w-sm font-book text-base leading-relaxed text-foreground/70">
          {reading
            ? "Follow a story or read a canon drop and it will find a home here."
            : own
              ? "Write an opening, invite collaborators, and let readers choose where it goes."
              : "This author’s published and collaborative stories will appear here."}
        </p>
        {(reading || own) && (
          <Button asChild variant="outline" className="mt-5">
            <Link to={reading ? "/" : "/create"}>
              {reading ? "Explore stories" : "Create a story"}
              <ArrowRight />
            </Link>
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
      {stories.map((story) => {
        const progress = progressFor(story);
        const readerLink = story.lastBranch ? { beat: story.lastBranch } : {};
        return (
          <article key={story.id} className="min-w-0">
            <Link
              to="/s/$storyId"
              params={{ storyId: story.id }}
              className="group block"
              aria-label={`Open ${story.title}`}
            >
              <div className="relative aspect-[3/4] overflow-hidden rounded-l-[3px] rounded-r-[10px] bg-secondary shadow-[5px_8px_18px_color-mix(in_oklab,var(--foreground)_12%,transparent)] ring-1 ring-foreground/10 transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transform-none">
                {story.cover ? (
                  <img
                    src={story.cover}
                    alt=""
                    width={600}
                    height={800}
                    loading="lazy"
                    className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.025] motion-reduce:transform-none"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col justify-between bg-linear-to-br from-secondary via-card to-accent/15 p-5 pl-7">
                    <BookOpen className="size-5 text-foreground/45" />
                    <div>
                      <p className="font-serif text-[clamp(1.65rem,3vw,2.4rem)] leading-[0.98] text-foreground">
                        {story.title}
                      </p>
                      <p className="mt-3 line-clamp-3 font-book text-sm leading-snug text-foreground/70">
                        {story.tagline}
                      </p>
                    </div>
                    <span className="text-[9px] uppercase tracking-[0.2em] text-foreground/45">
                      FictionStreams
                    </span>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-linear-to-r from-foreground/25 via-background/20 to-transparent" />
                <div className="pointer-events-none absolute inset-y-0 left-2.5 w-px bg-background/30" />
                <span
                  className={cn(
                    "absolute left-5 top-3 inline-flex max-w-[calc(100%-2.5rem)] items-center gap-1.5 rounded-full bg-background/90 px-2.5 py-1 text-[10px] font-medium text-foreground shadow-xs backdrop-blur-sm",
                    story.archived && "text-muted-foreground",
                  )}
                >
                  {!story.archived && story.status !== "ended" && story.status !== "upcoming" && (
                    <span className="size-1.5 rounded-full bg-accent" />
                  )}
                  {statusLabel(story)}
                </span>
                {story.closesAt && !story.archived && story.status !== "ended" && (
                  <div className="absolute right-2 top-2 hidden sm:block">
                    <CountdownPill closesAt={story.closesAt} variant="urgent" />
                  </div>
                )}
                {reading && story.lastBranch && story.readDrops > 0 && (
                  <div className="absolute inset-x-0 bottom-0 h-1.5 bg-foreground/20">
                    <div
                      className="h-full bg-accent transition-[width]"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                )}
              </div>
            </Link>

            <div className="mt-3 flex items-start justify-between gap-1">
              <div className="min-w-0">
                <Link
                  to="/s/$storyId"
                  params={{ storyId: story.id }}
                  className="block font-serif text-[25px] leading-[0.98] wrap-anywhere hover:opacity-70"
                >
                  {story.title}
                </Link>
                <p className="mt-2 line-clamp-2 font-book text-[15px] leading-snug text-foreground/75">
                  {story.tagline}
                </p>
              </div>
              {story.role === "creator" && onCover && onArchive && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="-mr-2 size-8 shrink-0"
                      aria-label={`Actions for ${story.title}`}
                    >
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => onCover(story.id)}>
                      Change cover
                    </DropdownMenuItem>
                    <DropdownMenuItem disabled={busy} onSelect={() => onArchive(story)}>
                      {story.archived ? "Restore story" : "Archive story"}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
              <span className="rounded-full bg-secondary px-2 py-1 text-foreground/70">
                {story.role === "creator" ? "Founded" : reading ? "Following" : "Co-authored"}
              </span>
              {story.contributors > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Users className="size-3" />
                  {story.contributors}
                </span>
              )}
              {reading && story.lastBranch && story.readDrops > 0 && story.canonDrops > 0 && (
                <span className="tabular-nums">
                  Drop {story.readDrops} of {story.canonDrops}
                </span>
              )}
            </div>

            {reading && (
              <Button
                asChild
                variant="link"
                className="mt-2 h-auto gap-1.5 p-0 text-xs font-medium text-foreground"
              >
                <Link to="/s/$storyId/read" params={{ storyId: story.id }} search={readerLink}>
                  {story.lastBranch ? "Resume reading" : "Start reading"}
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            )}
          </article>
        );
      })}
    </div>
  );
}
