import { useEffect, useState, type MouseEvent } from "react";
import { Link, useRouter, type LinkProps } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSoftDissolveExit } from "@/components/fs/SoftDissolve";

type Fallback = Pick<LinkProps, "to" | "params" | "search" | "hash">;

export function BackButton({
  fallback,
  className,
  label = "back",
}: {
  fallback: Fallback;
  className?: string;
  label?: string;
}) {
  const router = useRouter();
  const exit = useSoftDissolveExit();
  const [canGoBack, setCanGoBack] = useState(false);

  useEffect(() => {
    const idx = (window.history.state as { __TSR_index?: number } | null)?.__TSR_index ?? 0;
    setCanGoBack(idx > 0);
  }, []);

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // Let modified clicks (cmd/ctrl/middle) open the fallback in a new tab.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    exit(() => {
      if (canGoBack) {
        router.history.back();
      } else {
        router.navigate(fallback as LinkProps);
      }
    });
  };

  return (
    <Link
      {...(fallback as LinkProps)}
      onClick={onClick}
      aria-label={label}
      className={cn(
        "p-1 -ml-1 rounded-full hover:bg-foreground/5 text-foreground/50 hover:text-foreground transition-colors shrink-0",
        className,
      )}
    >
      <ChevronLeft className="size-4" />
    </Link>
  );
}
