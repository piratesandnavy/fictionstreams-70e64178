import { CANON_QUORUM } from "@/lib/quorum";
import { useCountdown } from "@/lib/use-countdown";
import { cn } from "@/lib/utils";

export function CountdownPill({
  closesAt,
  variant = "inline",
  className,
  quorumVotes,
}: {
  closesAt: string;
  /** Best distinct-voter count; when set, an expired round reads "waiting for votes". */
  quorumVotes?: number;
  variant?: "inline" | "chip" | "loud" | "urgent";
  className?: string;
}) {
  const c = useCountdown(closesAt);

  if (variant === "urgent") {
    if (c.phase === "pending") return null;
    if (c.phase === "closed") {
      return (
        <span
          className={cn(
            "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] lowercase bg-foreground/50 text-background/90 backdrop-blur-sm",
            className,
          )}
        >
          round closed
        </span>
      );
    }
    const urgent = c.phase === "closing-soon";
    return (
      <span
        className={cn(
          "inline-flex flex-col items-center leading-none rounded-md backdrop-blur-sm tabular-nums",
          urgent
            ? "bg-accent text-accent-foreground px-2 py-1 animate-urgent-pulse shadow-[0_0_0_3px_color-mix(in_oklab,var(--accent)_30%,transparent)]"
            : "bg-foreground/55 text-background px-1.5 py-0.5",
          className,
        )}
      >
        <span
          className={cn(
            "uppercase tracking-[0.12em] font-medium",
            urgent ? "text-[8px] opacity-90" : "text-[8px] opacity-70",
          )}
        >
          {urgent ? "closing" : "closes in"}
        </span>
        <span
          className={cn(
            "flex items-center gap-1 font-semibold",
            urgent ? "text-[13px] mt-0.5" : "text-[11px]",
          )}
        >
          {urgent && <span className="size-1.5 rounded-full bg-accent-foreground animate-pulse" />}
          {c.label}
        </span>
      </span>
    );
  }

  if (c.phase === "pending") {
    if (variant === "chip") {
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1 px-1.5 py-px rounded-full text-[10px] tabular-nums lowercase bg-foreground/5 text-foreground/30",
            className,
          )}
        >
          —
        </span>
      );
    }
    return (
      <span className={cn("text-[10px] text-foreground/25 lowercase tabular-nums", className)}>
        —
      </span>
    );
  }

  if (c.phase === "closed" && quorumVotes !== undefined) {
    return (
      <span className={cn("text-[10px] text-foreground/50 lowercase tabular-nums", className)}>
        {quorumVotes >= CANON_QUORUM
          ? "settling…"
          : `waiting for votes (${quorumVotes}/${CANON_QUORUM})`}
      </span>
    );
  }

  if (c.phase === "closed") {
    if (variant === "loud") {
      return (
        <span className={cn("text-[10px] text-foreground/40 lowercase", className)}>
          round closed
        </span>
      );
    }
    return (
      <span className={cn("text-[10px] text-foreground/30 lowercase", className)}>
        closed
      </span>
    );
  }


  const tone =
    c.phase === "closing-soon"
      ? "text-accent"
      : variant === "chip"
        ? "text-foreground/55"
        : "text-foreground/45";

  if (variant === "chip") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 px-1.5 py-px rounded-full text-[10px] tabular-nums lowercase",
          c.phase === "closing-soon" ? "bg-accent/10 text-accent" : "bg-foreground/5 text-foreground/55",
          className,
        )}
      >
        {c.phase === "closing-soon" && <span className="size-1 rounded-full bg-accent animate-pulse" />}
        {c.label}
      </span>
    );
  }

  return (
    <span className={cn("text-[10px] tabular-nums lowercase", tone, className)}>
      {variant === "loud" && c.phase === "closing-soon" ? "closing soon · " : "closes in "}
      {c.label}
    </span>
  );
}
