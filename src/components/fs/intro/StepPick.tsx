import { BookOpen, Users, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { stories } from "@/lib/mock-stories";
import { useCountdown } from "@/lib/use-countdown";

export function StepPick({
  picked,
  onPick,
}: {
  picked: string | null;
  onPick: (id: string) => void;
}) {
  const starters = stories.filter((s) => s.status !== "ended").slice(0, 3);
  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="inline-flex items-center gap-1.5 text-[10px] tracking-widest text-accent lowercase">
        <BookOpen className="size-3" /> step 05 · pick a season
      </div>
      <h2 className="font-serif text-[28px] leading-[1.15] lowercase text-pretty">
        which story do you want in on?
      </h2>
      <p className="text-[13px] text-foreground/55 lowercase leading-relaxed">
        each season ends when the story does. then a new one opens. you can switch any time.
      </p>

      <div className="space-y-2 mt-2">
        {starters.map((s) => {
          const active = picked === s.id;
          return (
            <button
              key={s.id}
              onClick={() => onPick(s.id)}
              className={cn(
                "w-full text-left p-3 rounded-xl ring-1 transition-all",
                active
                  ? "ring-accent/50 bg-accent/5"
                  : "ring-foreground/10 hover:ring-foreground/25 bg-foreground/[0.02]",
              )}
            >
              <div className="flex gap-3 items-start">
                <div className={cn("size-14 rounded-lg bg-gradient-to-br shrink-0", s.gradient)} />
                <div className="min-w-0 flex-1">
                  <div className="font-serif text-base lowercase truncate">{s.title}</div>
                  <div className="text-[11px] text-foreground/50 lowercase line-clamp-2 leading-snug mt-0.5">
                    {s.tagline}
                  </div>
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    {s.tags.slice(0, 2).map((t) => (
                      <span
                        key={t}
                        className="text-[9px] px-1.5 py-0.5 rounded-full bg-foreground/[0.04] text-foreground/55 lowercase"
                      >
                        {t}
                      </span>
                    ))}
                    <span className="inline-flex items-center gap-1 text-[9px] text-foreground/45 lowercase tabular-nums">
                      <Users className="size-2.5" /> {s.contributors}
                    </span>
                    {s.closesAt && <ClosesIn iso={s.closesAt} />}
                  </div>
                </div>
                {active && (
                  <span className="text-[10px] text-accent lowercase shrink-0 mt-1">picked</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ClosesIn({ iso }: { iso: string }) {
  const c = useCountdown(iso);
  if (c.phase === "closed" || c.phase === "pending") return null;
  return (
    <span className="inline-flex items-center gap-1 text-[9px] text-accent/80 lowercase tabular-nums">
      <Clock className="size-2.5" /> closes {c.label}
    </span>
  );
}
