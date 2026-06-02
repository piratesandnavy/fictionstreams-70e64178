import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import type { Story } from "@/lib/mock-stories";
import { CountdownPill } from "./CountdownPill";
import { AuthorLink } from "./AuthorLink";
import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

export function StoryHeader({
  story,
  onJumpLive,
}: {
  story: Story;
  onJumpLive?: () => void;
}) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 120);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const topContributors = (story.contributorsList ?? []).slice(0, 3);

  return (
    <>
      <header className="space-y-4">
        <div className={cn("aspect-[16/9] w-full rounded-2xl bg-gradient-to-br relative overflow-hidden ring-1 ring-foreground/5", story.gradient)}>
          <img
            src={story.cover}
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-foreground/10 to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
            <div className="text-[10px] text-background/90 lowercase tabular-nums">
              {story.seasonsCount} season{story.seasonsCount !== 1 ? "s" : ""} · {story.contributors} authors
            </div>
            {story.closesAt && story.status !== "ended" && (
              <CountdownPill closesAt={story.closesAt} variant="chip" />
            )}
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="font-serif text-4xl lowercase leading-tight">{story.title}</h1>
          <p className="text-[13px] text-foreground/55 lowercase">{story.tagline}</p>
          {story.synopsis && (
            <p className="font-serif text-[15px] text-foreground/70 leading-relaxed pt-2">
              {story.synopsis}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3 pt-1 text-[11px] text-foreground/45 lowercase">
          <span>by <AuthorLink handle={story.author} className="text-foreground/65" /></span>
          {topContributors.length > 0 && (
            <>
              <span className="text-foreground/20">·</span>
              <div className="flex -space-x-1.5">
                {topContributors.map((c) => (
                  <span
                    key={c.handle}
                    title={c.handle}
                    className={cn("size-5 rounded-full ring-2 ring-background", c.hue)}
                  />
                ))}
              </div>
              <span>+{Math.max(0, story.contributors - topContributors.length)}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 pt-2">
          <Link
            to="/s/$storyId/read"
            params={{ storyId: story.id }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-foreground text-background text-[12px] lowercase font-medium hover:opacity-90 transition-opacity"
          >
            <BookOpen className="size-3.5" />
            read
          </Link>
          {onJumpLive && story.status !== "ended" && (
            <button
              onClick={onJumpLive}
              className="px-4 py-2 rounded-full ring-1 ring-foreground/15 text-[12px] lowercase hover:ring-foreground/30 transition-colors"
            >
              jump to live round →
            </button>
          )}
        </div>
      </header>

      {/* sticky compact */}
      <div
        className={cn(
          "fixed top-[60px] inset-x-0 z-10 transition-all duration-200 pointer-events-none",
          scrolled ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2",
        )}
      >
        <div className="max-w-[480px] mx-auto px-6">
          <div className="bg-background/90 backdrop-blur-sm ring-1 ring-foreground/10 rounded-full px-3 py-1.5 flex items-center justify-between gap-2 pointer-events-auto shadow-sm shadow-foreground/5">
            <span className="font-serif text-sm lowercase truncate text-foreground/85">{story.title}</span>
            <Link
              to="/s/$storyId/read"
              params={{ storyId: story.id }}
              className="text-[11px] lowercase text-foreground/60 hover:text-foreground shrink-0"
            >
              read →
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
