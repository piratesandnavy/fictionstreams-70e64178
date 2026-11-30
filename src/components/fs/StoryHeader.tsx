import { Link } from "@tanstack/react-router";
import type { Story } from "@/lib/mock-stories";
import { CountdownPill } from "./CountdownPill";
import { BookOpen, Vote } from "lucide-react";
import { useReaderState } from "@/lib/use-reader-state";
import { Button } from "@/components/ui/button";


export function StoryHeader({
  story,
  beat,
}: {
  story: Story;
  beat?: string;
}) {
  const { bookmark } = useReaderState(story.id);


  return (
    <header className="space-y-3">
      <h1 className="sr-only">{story.title}</h1>
      <div className="aspect-[3/4] w-full rounded-lg bg-foreground relative overflow-hidden ring-1 ring-border">
        <img
          src={story.cover}
          alt={`${story.title} cover`}
          className="absolute inset-0 size-full object-contain"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-foreground/95 via-foreground/70 to-transparent px-4 pb-4 pt-12 text-primary-foreground">
          <p className="font-serif text-xl leading-snug">{story.tagline}</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[10px] text-primary-foreground/85 tabular-nums">
            {story.seasonsCount} season{story.seasonsCount !== 1 ? "s" : ""} · {story.contributors} authors
            {(story.readersCount ?? 0) > 0 && <> · {story.readersCount} reader{story.readersCount === 1 ? "" : "s"}</>}
          </div>
          {story.closesAt && story.status !== "ended" && (
            <CountdownPill closesAt={story.closesAt} variant="chip" />
          )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button asChild className="h-auto min-h-12 min-w-0 gap-1.5 px-2 py-2 text-xs whitespace-normal leading-snug">
        <Link
          to="/s/$storyId/read"
          params={{ storyId: story.id }}
          search={beat || bookmark?.branchId ? { beat: beat ?? bookmark?.branchId } : {}}
        >
          <BookOpen className="size-3.5 shrink-0" />
          <span>Continue reading</span>
        </Link>
        </Button>
        {story.status !== "ended" && (
          <Button asChild variant="outline" className="h-auto min-h-12 min-w-0 gap-1.5 px-2 py-2 text-xs whitespace-normal leading-snug">
            <Link to="/s/$storyId/read" params={{ storyId: story.id }} hash="pending">
              <Vote className="size-3.5 shrink-0" />
              <span>Vote on next drop</span>
            </Link>
          </Button>
        )}
      </div>
    </header>
  );
}
