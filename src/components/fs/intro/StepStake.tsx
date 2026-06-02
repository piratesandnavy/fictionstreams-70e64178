import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

const options = [
  { id: "a", text: "she pressed play. the tape recorded over itself.", stake: 240, pct: 62, winner: true },
  { id: "b", text: "the radio whispered her mother's name.", stake: 95, pct: 24, winner: false },
  { id: "c", text: "she threw the radio into the river.", stake: 55, pct: 14, winner: false },
];

export function StepStake({
  demoChoice,
  onPick,
}: {
  demoChoice: string | null;
  onPick: (id: string) => void;
}) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!demoChoice) {
      setRevealed(false);
      return;
    }
    const t = setTimeout(() => setRevealed(true), 1100);
    return () => clearTimeout(t);
  }, [demoChoice]);

  const picked = options.find((o) => o.id === demoChoice);
  const youWon = picked?.winner;
  const payout = picked ? Math.round(20 * (1 + picked.pct / 100)) : 0;

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="inline-flex items-center gap-1.5 text-[10px] tracking-widest text-accent lowercase">
        <Zap className="size-3" /> step 03 · try staking
      </div>
      <h2 className="font-serif text-[28px] leading-[1.15] lowercase text-pretty">
        back the beat you want to win.
      </h2>
      <p className="text-[13px] text-foreground/55 lowercase leading-relaxed">
        pick one. 20 ★ stake. if it wins canon, you earn more back. if it loses, your stake goes to the winners.
      </p>

      <div className="space-y-1.5 mt-2">
        {options.map((o) => {
          const active = demoChoice === o.id;
          const dim = demoChoice && !active;
          return (
            <button
              key={o.id}
              onClick={() => !demoChoice && onPick(o.id)}
              disabled={!!demoChoice}
              className={cn(
                "w-full text-left p-3 rounded-xl ring-1 transition-all",
                active
                  ? "ring-accent/50 bg-accent/5"
                  : dim
                    ? "ring-foreground/5 bg-foreground/[0.01] opacity-50"
                    : "ring-foreground/10 hover:ring-foreground/25 bg-foreground/[0.02]",
              )}
            >
              <p className="font-serif text-[13px] italic text-foreground/85 leading-snug">{o.text}</p>
              <div className="flex items-center gap-2 mt-2 text-[10px] text-foreground/45 lowercase tabular-nums">
                <span>{o.stake} ★ staked</span>
                <span>·</span>
                <span>{o.pct}%</span>
                {active && !revealed && (
                  <span className="ml-auto text-accent animate-pulse">backed →</span>
                )}
                {active && revealed && youWon && (
                  <span className="ml-auto text-emerald-500">canonized ✓</span>
                )}
                {active && revealed && !youWon && (
                  <span className="ml-auto text-foreground/50">didn't win</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {demoChoice && !revealed && (
        <div className="flex items-center gap-2 text-[11px] text-foreground/45 lowercase animate-in fade-in duration-300">
          <span className="size-1.5 rounded-full bg-accent animate-pulse" />
          round closing…
        </div>
      )}
      {revealed && (
        <div
          className={cn(
            "p-3 rounded-xl ring-1 animate-in fade-in slide-in-from-bottom-2 duration-400",
            youWon
              ? "ring-emerald-500/30 bg-emerald-500/5"
              : "ring-foreground/10 bg-foreground/[0.02]",
          )}
        >
          <p className="text-[12px] lowercase leading-relaxed">
            {youWon ? (
              <>
                <span className="text-emerald-500 font-medium">+{payout} ★</span>{" "}
                <span className="text-foreground/70">
                  — your beat became canon. stake returned with the loser pool split among backers.
                </span>
              </>
            ) : (
              <span className="text-foreground/70">
                <span className="text-foreground font-medium">−20 ★</span> — that line didn't win. your stake went to the readers who backed canon. no penalty beyond the stake.
              </span>
            )}
          </p>
        </div>
      )}
    </div>
  );
}
