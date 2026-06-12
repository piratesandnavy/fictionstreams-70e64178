import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const options = [
  { id: "a", text: "She pressed play. The tape recorded over itself.", stake: 240, pct: 62, winner: true },
  { id: "b", text: "The radio whispered her mother's name.", stake: 95, pct: 24, winner: false },
  { id: "c", text: "She threw the radio into the river.", stake: 55, pct: 14, winner: false },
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
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="text-[10px] tracking-[0.3em] uppercase text-ink/45">
        No. 02 &mdash; The Stake
      </div>
      <h2 className="font-serif text-[36px] leading-[1.08] text-ink text-balance">
        Back the line you want to win.
      </h2>
      <p className="font-serif italic text-[16px] leading-snug text-ink/65">
        Pick one. Twenty <span>★</span> on the table. Right answers pay; wrong ones fund the readers who saw it first.
      </p>

      <div className="border-t border-ink/15 pt-4 space-y-3">
        {options.map((o) => {
          const active = demoChoice === o.id;
          const dim = demoChoice && !active;
          return (
            <button
              key={o.id}
              onClick={() => !demoChoice && onPick(o.id)}
              disabled={!!demoChoice}
              className={cn(
                "w-full text-left py-3 border-b border-ink/10 transition-opacity",
                active ? "opacity-100" : dim ? "opacity-40" : "opacity-100 hover:opacity-100",
              )}
            >
              <p className="font-serif italic text-[15px] text-ink/85 leading-snug">{o.text}</p>
              <div className="flex items-center gap-2 mt-1.5 text-[10px] text-ink/45 tabular-nums">
                <span>{o.stake} ★</span>
                <span>·</span>
                <span>{o.pct}%</span>
                {active && !revealed && (
                  <span className="ml-auto text-ink/70 italic">backed&hellip;</span>
                )}
                {active && revealed && youWon && (
                  <span className="ml-auto text-emerald-700 italic">canonized</span>
                )}
                {active && revealed && !youWon && (
                  <span className="ml-auto text-ink/50 italic">did not win</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {demoChoice && !revealed && (
        <p className="text-[12px] text-ink/55 italic animate-in fade-in duration-300">
          The round is closing.
        </p>
      )}
      {revealed && (
        <p className="font-serif text-[14px] text-ink/80 leading-relaxed animate-in fade-in duration-300">
          {youWon ? (
            <>
              <span className="font-medium text-emerald-700">+{payout} ★</span>{" "}
              — your line became canon. Your stake returns, with a share of the losing pool.
            </>
          ) : (
            <>
              <span className="font-medium">−20 ★</span> — that line did not win. Your stake went to the readers who backed canon. No penalty beyond it.
            </>
          )}
        </p>
      )}
    </div>
  );
}
