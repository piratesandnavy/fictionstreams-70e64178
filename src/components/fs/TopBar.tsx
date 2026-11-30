import { SeasonSwitcher } from "./SeasonSwitcher";
import { useFsUi } from "./FsUiContext";
import { NotificationsBell } from "./NotificationsBell";
import { Leaderboard } from "./Leaderboard";
import { useWallet } from "@/lib/use-wallet";
import { useReaderState } from "@/lib/use-reader-state";
import { FastForward, BookOpen, Search, Trophy } from "lucide-react";
import { BackButton } from "./BackButton";
import { FavoriteStoryButton } from "./FavoriteStoryButton";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { useState } from "react";
import type { Story } from "@/lib/mock-stories";



export function TopBar({
  storyId,
  activeSeasonId,
  onSeasonChange,
  onAdvanceTime,
  readHref,
  story,
  closeVote,
}: {
  storyId: string;
  activeSeasonId: string;
  onSeasonChange: (id: string) => void;
  onAdvanceTime?: () => void;
  readHref?: boolean;
  story?: Story;
  closeVote?: {
    votes: number;
    contributors: number;
    voted: boolean;
    pending: boolean;
    onVote: () => void;
  };
}) {
  const { openSignIn, user } = useFsUi();
  const { balance } = useWallet();
  const { bookmark } = useReaderState(storyId);
  const [boardOpen, setBoardOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-20 flex justify-center py-3 bg-background/80 backdrop-blur-sm">
      <div className="w-full max-w-[480px] px-6 flex flex-col gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <BackButton fallback={{ to: "/" }} label="back to discovery" />
          <SeasonSwitcher activeId={activeSeasonId} onChange={onSeasonChange} story={story} />
        </div>

        <div className="flex items-center justify-end gap-1">
          {readHref && (
            <Link
              to="/s/$storyId/read"
              params={{ storyId }}
              search={{ beat: bookmark?.branchId }}
              className="p-1.5 rounded-full hover:bg-foreground/5 text-foreground/60 hover:text-foreground transition-colors"
              aria-label="reader mode"
            >
              <BookOpen className="size-4" />
            </Link>
          )}

          <FavoriteStoryButton storyId={storyId} />
          <Link
            to="/search"
            className="p-1.5 rounded-full hover:bg-foreground/5 text-foreground/60 hover:text-foreground transition-colors"
            aria-label="search"
          >
            <Search className="size-4" />
          </Link>
          <button
            onClick={() => setBoardOpen(true)}
            className="p-1.5 rounded-full hover:bg-foreground/5 text-foreground/60 hover:text-foreground transition-colors"
            aria-label="leaderboard"
          >
            <Trophy className="size-4" />
          </button>
          <NotificationsBell />
          {onAdvanceTime && (
            <button
              onClick={onAdvanceTime}
              title="close voting round (dev)"
              className="flex items-center gap-1 px-2 py-1 rounded-full ring-1 ring-foreground/10 text-foreground/40 hover:text-foreground hover:ring-foreground/30 text-[10px] lowercase"
            >
              <FastForward className="size-3" />
              close
            </button>
          )}
          {closeVote && (
            <button
              onClick={closeVote.onVote}
              disabled={closeVote.pending || closeVote.voted}
              title={
                closeVote.voted
                  ? `you voted to close — ${closeVote.votes}/${closeVote.contributors} so far`
                  : "vote to close this round early — needs >51% of contributors"
              }
              className={cn(
                "flex items-center gap-1 px-2 py-1 rounded-full ring-1 text-[10px] lowercase transition-colors disabled:cursor-default",
                closeVote.voted
                  ? "ring-accent/40 text-accent bg-accent/5"
                  : "ring-foreground/10 text-foreground/40 hover:text-foreground hover:ring-foreground/30",
              )}
            >
              <FastForward className="size-3" />
              close
              {closeVote.voted && (
                <span className="tabular-nums ml-0.5">
                  {closeVote.votes}/{closeVote.contributors}
                </span>
              )}
            </button>
          )}
          {user ? (
            <Link
              to="/u/$handle"
              params={{ handle: user.handle.replace(/^@/, "") }}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full ring-1 ring-foreground/5 bg-foreground/[0.02] hover:ring-foreground/20 transition-colors"
              aria-label="your profile"
              title="profile · wallet"
            >
              <span className={cn("size-3 rounded-full", user.hue)} />
              <span className="text-[11px] font-medium tabular-nums">
                {balance.toLocaleString()}
              </span>
              <span className="text-[10px] text-accent">★</span>
            </Link>
          ) : (
            <button
              onClick={openSignIn}
              className="px-2.5 py-1 rounded-full ring-1 ring-foreground/10 hover:ring-foreground/30 text-[11px] font-medium lowercase transition-colors"
            >
              sign in
            </button>
          )}
        </div>
      </div>

      <Leaderboard open={boardOpen} onOpenChange={setBoardOpen} />
    </nav>
  );
}
