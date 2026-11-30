import type { LedgerRow } from "@/lib/wallet.server";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function ConvictionOwn({ rows }: { rows: LedgerRow[] }) {
  if (rows.length === 0) {
    return (
      <p className="text-[12px] text-foreground/40 lowercase">no live convictions.</p>
    );
  }
  const max = rows.reduce((m, r) => Math.max(m, r.amount), 1);
  return (
    <ul className="space-y-2">
      {rows.slice(0, 8).map((r) => {
        const dots = Math.max(1, Math.min(5, Math.round((r.amount / max) * 5)));
        const storyId = r.storyId ?? "";
        return (
          <li key={r.id}>
            <Link
              to="/s/$storyId/read"
              params={{ storyId }}
              className="flex items-center gap-3 group"
            >
              <span className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span
                    key={i}
                    className={cn(
                      "size-1.5 rounded-full",
                      i < dots ? "bg-foreground" : "bg-foreground/15",
                    )}
                  />
                ))}
              </span>
              <span className="font-serif text-sm tabular-nums text-foreground/85">
                {r.amount}
              </span>
              <span className="text-[10px] text-foreground/30">★</span>
              <span className="text-[11px] text-foreground/50 lowercase truncate group-hover:text-foreground transition-colors">
                → {storyId}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function ConvictionPublic({
  stakeCount,
  storyCount,
}: {
  stakeCount: number;
  storyCount: number;
}) {
  if (stakeCount === 0) {
    return (
      <p className="text-[12px] text-foreground/40 lowercase">no live convictions.</p>
    );
  }
  return (
    <p className="font-serif text-base text-foreground/70 lowercase">
      {stakeCount} active conviction{stakeCount === 1 ? "" : "s"} across {storyCount}{" "}
      stor{storyCount === 1 ? "y" : "ies"}.
    </p>
  );
}
