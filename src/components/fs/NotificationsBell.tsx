import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Bell } from "lucide-react";
import { useFsUi } from "./FsUiContext";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import type { NotificationType } from "@/lib/mock-notifications";

const dotColor: Record<NotificationType, string> = {
  stake_won: "bg-emerald-500",
  stake_lost: "bg-foreground/30",
  reply: "bg-sky-400",
  reaction: "bg-sky-400",
  follow: "bg-rose-400",
  round_settled: "bg-emerald-500",
  branch_canon: "bg-emerald-500",
  system: "bg-accent",
  collab_invite: "bg-amber-400",
  collab_accepted: "bg-emerald-500",
  invite_pending: "bg-amber-400",
  season_opened: "bg-sky-400",
  vote_opened: "bg-violet-400",
  vote_resolved: "bg-violet-500",
  publish_live: "bg-emerald-500",
  mention: "bg-rose-400",
};

function renderText(text: string) {
  // *foo* → italic
  const parts = text.split(/(\*[^*]+\*)/g);
  return parts.map((p, i) =>
    p.startsWith("*") && p.endsWith("*") ? (
      <em key={i} className="not-italic font-medium text-foreground/85">{p.slice(1, -1)}</em>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}

export function NotificationsBell() {
  const { notifications, unreadCount, markAllRead } = useFsUi();
  const [open, setOpen] = useState(false);

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o && unreadCount > 0) setTimeout(markAllRead, 600);
      }}
    >
      <PopoverTrigger asChild>
        <button aria-label={`notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`} className="relative p-1.5 rounded-full hover:bg-foreground/5 transition-colors">
          <Bell className="size-4 text-foreground/60" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 size-1.5 rounded-full bg-accent" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[340px] p-0 bg-background border-foreground/10 rounded-xl overflow-hidden shadow-[0_8px_40px_-12px_rgba(0,0,0,0.12)]"
      >
        <div className="px-4 pt-3 pb-2 flex items-center justify-between">
          <span className="text-[10px] tracking-[0.15em] text-foreground/40 lowercase">
            notifications
          </span>
          {notifications.some((n) => n.unread) && (
            <button onClick={markAllRead} className="text-[10px] text-foreground/40 hover:text-foreground lowercase">
              mark all read
            </button>
          )}
        </div>
        <div className="max-h-[420px] overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="px-4 py-8 text-center text-[12px] text-foreground/40 lowercase">
              you're all caught up.
            </div>
          ) : (
            notifications.map((n) => {
              const inner = (
                <div className="flex items-start gap-3 px-4 py-3 hover:bg-foreground/[0.03] transition-colors">
                  <span className={cn("size-1.5 rounded-full mt-2 shrink-0", dotColor[n.type])} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] text-foreground/70 leading-snug lowercase">
                      {renderText(n.text)}
                    </p>
                    <span className="text-[10px] text-foreground/35 lowercase">{n.when}</span>
                  </div>
                  {n.unread && <span className="size-1.5 rounded-full bg-accent shrink-0 mt-2" />}
                </div>
              );
              if (n.deeplink) {
                return (
                  <Link
                    key={n.id}
                    to={n.deeplink}
                    onClick={() => setOpen(false)}
                    className="block"
                  >
                    {inner}
                  </Link>
                );
              }
              if (n.storyId) {
                return (
                  <Link
                    key={n.id}
                    to="/s/$storyId/read"
                    params={{ storyId: n.storyId }}
                    onClick={() => setOpen(false)}
                    className="block"
                  >
                    {inner}
                  </Link>
                );
              }
              return <div key={n.id}>{inner}</div>;
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
