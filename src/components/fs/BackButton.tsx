import { type MouseEvent } from "react";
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

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // Let modified clicks (cmd/ctrl/middle) open the destination in a new tab.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    exit(() => {
      // App back controls move up to a known destination, not through hashes,
      // drawers, or other transient entries in the browser history.
      router.navigate(fallback as LinkProps);
    });
  };

  return (
    <Link
      {...(fallback as LinkProps)}
      onClick={onClick}
      aria-label={label}
      className={cn(
        "-ml-1 shrink-0 touch-manipulation rounded-full p-1 text-foreground/50 transition-[color,background-color,transform] duration-100 hover:bg-foreground/5 hover:text-foreground active:scale-95 active:bg-foreground/10",
        className,
      )}
    >
      <ChevronLeft className="size-4" />
    </Link>
  );
}
