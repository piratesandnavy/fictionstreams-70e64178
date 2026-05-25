import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { contributors } from "@/lib/mock-story";
import { useFsUi } from "./FsUiContext";
import { useWallet } from "@/lib/use-wallet";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { Trophy } from "lucide-react";

function parseEarned(s: string): number {
  const n = parseFloat(s);
  if (Number.isNaN(n)) return 0;
  return s.toLowerCase().includes("k") ? n * 1000 : n;
}

const DELTAS = [2, 1, -1, 3, 0, -2, 1, 0, 2, -1];

export function Leaderboard({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { user } = useFsUi();
  const { lifetimeEarned, winRate } = useWallet();

  const ranked = [...contributors]
    .sort((a, b) => parseEarned(b.earned) - parseEarned(a.earned))
    .slice(0, 10);
  const userIndex = user ? ranked.findIndex((c) => c.handle === user.handle) : -1;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="bg-background border-foreground/5 rounded-t-2xl sm:max-w-[480px] sm:mx-auto max-h-[85vh] overflow-y-auto"
      >
        <SheetHeader>
          <SheetTitle className="font-serif text-xl lowercase font-normal text-foreground/80 flex items-center gap-2">
            <Trophy className="size-4 text-accent" />
            season leaderboard
          </SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-1">
          {ranked.map((c, i) => (
            <Row
              key={c.handle}
              rank={i + 1}
              handle={c.handle}
              hue={c.hue}
              earned={c.earned}
              winRate={c.winRate}
              delta={DELTAS[i] ?? 0}
              isYou={user?.handle === c.handle}
              onClick={() => onOpenChange(false)}
            />
          ))}
        </div>

        {user && userIndex === -1 && (
          <div className="mt-4 pt-3 border-t border-foreground/5">
            <Row
              rank={ranked.length + 7}
              handle={user.handle}
              hue={user.hue}
              earned={`${lifetimeEarned}`}
              winRate={winRate}
              delta={1}
              isYou
              onClick={() => onOpenChange(false)}
            />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Row({
  rank,
  handle,
  hue,
  earned,
  winRate,
  delta,
  isYou,
  onClick,
}: {
  rank: number;
  handle: string;
  hue: string;
  earned: string;
  winRate: number;
  delta: number;
  isYou?: boolean;
  onClick?: () => void;
}) {
  const inner = (
    <div
      className={cn(
        "flex items-center gap-3 p-2.5 rounded-xl transition-colors",
        isYou ? "ring-1 ring-accent/30 bg-accent/5" : "hover:bg-foreground/[0.025]",
      )}
    >
      <span className="font-serif text-sm text-foreground/45 tabular-nums w-6 text-right">{rank}</span>
      <div className={cn("size-7 rounded-full outline-1 -outline-offset-1 outline-black/5", hue)} />
      <div className="flex-1 min-w-0">
        <div className="text-[13px] lowercase truncate">
          {handle}
          {isYou && <span className="text-[10px] text-accent ml-1.5">you</span>}
        </div>
        <div className="text-[10px] text-foreground/40 lowercase tabular-nums">{winRate}% win rate</div>
      </div>
      <div className="text-right shrink-0">
        <div className="font-serif text-sm tabular-nums text-foreground/85">{earned} ★</div>
        <div
          className={cn(
            "text-[10px] tabular-nums lowercase",
            delta > 0 ? "text-emerald-700" : delta < 0 ? "text-foreground/40" : "text-foreground/30",
          )}
        >
          {delta > 0 ? `▲ ${delta}` : delta < 0 ? `▼ ${Math.abs(delta)}` : "—"}
        </div>
      </div>
    </div>
  );
  return (
    <Link
      to="/u/$handle"
      params={{ handle: handle.replace(/^@/, "") }}
      onClick={onClick}
      className="block"
    >
      {inner}
    </Link>
  );
}
