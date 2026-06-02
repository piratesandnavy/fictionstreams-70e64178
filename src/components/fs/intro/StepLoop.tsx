import { PenLine, Coins, Crown } from "lucide-react";
import { cn } from "@/lib/utils";

const stages = [
  {
    icon: PenLine,
    label: "propose",
    time: "24h",
    desc: "anyone writes a candidate next beat. up to 280 chars.",
  },
  {
    icon: Coins,
    label: "stake",
    time: "12h",
    desc: "readers stake ★ on the beat they believe should be canon.",
  },
  {
    icon: Crown,
    label: "canonize",
    time: "instant",
    desc: "highest-staked beat becomes canon. winners earn ★.",
  },
];

export function StepLoop() {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="inline-flex items-center gap-1.5 text-[10px] tracking-widest text-accent lowercase">
        <Coins className="size-3" /> step 02 · how a round works
      </div>
      <h2 className="font-serif text-[28px] leading-[1.15] lowercase text-pretty">
        each line of canon is decided in a round.
      </h2>
      <p className="text-[13px] text-foreground/55 lowercase leading-relaxed">
        three phases. about 36 hours. then it repeats, forever, until the story ends.
      </p>

      <ol className="space-y-2 mt-2">
        {stages.map((s, i) => (
          <li
            key={s.label}
            className={cn(
              "relative p-3 rounded-xl ring-1 ring-foreground/10 bg-foreground/[0.02] flex gap-3 items-start",
              "animate-in fade-in slide-in-from-bottom-2 duration-500 fill-mode-both",
              i === 0 && "delay-100",
              i === 1 && "delay-300",
              i === 2 && "delay-500",
            )}
          >
            <div className="size-8 rounded-lg bg-accent/10 ring-1 ring-accent/20 flex items-center justify-center shrink-0">
              <s.icon className="size-4 text-accent" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className="font-serif text-base lowercase">{s.label}</span>
                <span className="text-[10px] text-foreground/40 lowercase tabular-nums">
                  {s.time}
                </span>
              </div>
              <p className="text-[11.5px] text-foreground/55 lowercase leading-snug mt-0.5">
                {s.desc}
              </p>
            </div>
            {i < stages.length - 1 && (
              <div className="absolute -bottom-1 left-[26px] w-px h-2 bg-foreground/15" />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
