import { useState } from "react";
import { cn } from "@/lib/utils";

const REACTIONS = ["chills", "gasp", "perfect", "dark"] as const;

export function BranchReactions({
  initial,
}: {
  initial?: Record<string, number>;
}) {
  const [counts, setCounts] = useState<Record<string, number>>(() => ({
    chills: initial?.chills ?? 0,
    gasp: initial?.gasp ?? 0,
    perfect: initial?.perfect ?? 0,
    dark: initial?.dark ?? 0,
  }));
  const [reacted, setReacted] = useState<Record<string, boolean>>({});

  const tap = (k: string) => {
    if (reacted[k]) return;
    setReacted((r) => ({ ...r, [k]: true }));
    setCounts((c) => ({ ...c, [k]: c[k] + 1 }));
  };

  return (
    <div className="flex flex-wrap gap-1.5">
      {REACTIONS.map((r) => {
        const active = reacted[r];
        const count = counts[r];
        return (
          <button
            key={r}
            onClick={() => tap(r)}
            className={cn(
              "flex items-center gap-1 px-2 py-1 rounded-full text-[10px] lowercase transition-all active:scale-95",
              active
                ? "bg-accent/15 ring-1 ring-accent/30 text-foreground"
                : "ring-1 ring-foreground/5 text-foreground/45 hover:ring-foreground/20 hover:text-foreground/70",
            )}
          >
            <span>{r}</span>
            {count > 0 && <span className="tabular-nums opacity-70">{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
