import { useCountdown } from "@/lib/use-countdown";
import { cn } from "@/lib/utils";

export function CountdownPill({
  closesAt,
  variant = "inline",
  className,
}: {
  closesAt: string;
  variant?: "inline" | "chip" | "loud";
  className?: string;
}) {
  const c = useCountdown(closesAt);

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
