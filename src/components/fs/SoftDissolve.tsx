import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Soft dissolve page transition — a blurred, grainy reveal that gradually
 * settles, evoking a powerpoint dissolve rather than a flat fade.
 * The grain overlay is removed shortly after the animation completes.
 */
export function SoftDissolve({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const [grain, setGrain] = useState(true);
  useEffect(() => {
    const id = setTimeout(() => setGrain(false), 820);
    return () => clearTimeout(id);
  }, []);
  return (
    <div className={cn("relative soft-dissolve", className)}>
      {grain && <span className="soft-dissolve-grain" aria-hidden />}
      {children}
    </div>
  );
}
