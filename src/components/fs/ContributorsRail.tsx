import type { ReactNode } from "react";
import type { StoryParticipant } from "@/lib/story-participants";
import { Button } from "@/components/ui/button";
import { useFsUi } from "./FsUiContext";

export function ContributorsRail({
  participants = [],
  action,
}: {
  participants?: StoryParticipant[];
  action?: ReactNode;
}) {
  const { openAuthor } = useFsUi();
  if (participants.length === 0 && !action) return null;
  return (
    <section aria-label="story participants" className="flex items-center gap-4 overflow-x-auto no-scrollbar pb-2 -mx-1 px-1">
      {participants.map((c) => (
        <Button
          variant="ghost"
          key={c.handle}
          onClick={() => openAuthor(c.handle)}
          aria-label={`view ${c.handle}'s profile`}
          className="h-auto p-0 rounded-none shrink-0 flex items-center gap-2 hover:bg-transparent hover:opacity-80 transition-opacity"
        >
          <div
            className={`size-6 rounded-full ${c.hue} outline-1 -outline-offset-1 outline-foreground/5`}
          />
          <span className="text-[11px] text-foreground/50 lowercase">{c.handle}</span>
        </Button>
      ))}
      {action && <div className="ml-auto shrink-0 pl-1">{action}</div>}
    </section>
  );
}
