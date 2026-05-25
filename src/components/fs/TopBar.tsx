import { SeasonSwitcher } from "./SeasonSwitcher";
import { useFsUi } from "./FsUiContext";
import { FastForward } from "lucide-react";

export function TopBar({
  activeSeasonId,
  onSeasonChange,
  onAdvanceTime,
}: {
  activeSeasonId: string;
  onSeasonChange: (id: string) => void;
  onAdvanceTime?: () => void;
}) {
  const { openWallet } = useFsUi();
  return (
    <nav className="sticky top-0 z-20 flex justify-center py-4 bg-background/80 backdrop-blur-sm">
      <div className="w-full max-w-[480px] px-6 flex items-center justify-between">
        <SeasonSwitcher activeId={activeSeasonId} onChange={onSeasonChange} />
        <div className="flex items-center gap-2">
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
          <button
            onClick={openWallet}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full ring-1 ring-foreground/5 bg-foreground/[0.02] hover:ring-foreground/20 transition-colors"
          >
            <span className="text-[11px] font-medium tabular-nums">1,240</span>
            <span className="text-[10px] text-accent">★</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
