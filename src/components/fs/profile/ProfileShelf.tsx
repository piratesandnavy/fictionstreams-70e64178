import { Link } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { ProfileStory } from "@/lib/profile-hub.server";

export function ProfileShelf({ stories, reading = false, onCover, onArchive, busy = false }: {
  stories: ProfileStory[]; reading?: boolean;
  onCover?: (id: string) => void; onArchive?: (story: ProfileStory) => void; busy?: boolean;
}) {
  if (!stories.length) return <p className="py-8 text-sm text-muted-foreground">{reading ? "Your reading shelf is empty." : "No stories here yet."}</p>;
  return <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
    {stories.map((story) => <article key={story.id} className="min-w-0">
      <Link to={reading && story.lastBranch ? "/s/$storyId/read" : "/s/$storyId"} params={{ storyId: story.id }}
        search={reading && story.lastBranch ? { beat: story.lastBranch } : {}}
        className="group block">
        <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-muted">
          {story.cover ? <img src={story.cover} alt={story.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none" />
            : <div className="flex h-full items-center justify-center"><BookOpen className="size-8 text-muted-foreground" /></div>}
          <span className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] rounded bg-background/90 px-2 py-1 text-[10px] text-foreground backdrop-blur-sm">{story.archived ? "archived" : story.status}</span>
        </div>
        <h3 className="mt-2 font-serif text-xl leading-tight break-words">{story.title}</h3>
        <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{story.tagline}</p>
      </Link>
      <div className="mt-2 flex items-center justify-between gap-1 text-[11px] text-muted-foreground">
        <span>{reading ? (story.lastBranch ? "Continue reading" : "Start reading") : story.role}</span>
        {story.role === "creator" && onCover && onArchive ? <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="size-7" aria-label={`Actions for ${story.title}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => onCover(story.id)}>Change cover</DropdownMenuItem>
            <DropdownMenuItem disabled={busy} onSelect={() => onArchive(story)}>{story.archived ? "Restore story" : "Archive story"}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu> : <ArrowUpRight className="size-3" />}
      </div>
    </article>)}
  </div>;
}