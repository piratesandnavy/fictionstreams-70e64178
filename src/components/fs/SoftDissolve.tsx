import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

type ExitFn = (after: () => void) => void;

const SoftDissolveContext = createContext<{ exit: ExitFn } | null>(null);

export function useSoftDissolveExit(): ExitFn {
  const ctx = useContext(SoftDissolveContext);
  return ctx?.exit ?? ((after) => after());
}

/**
 * Soft dissolve page transition — a blurred, grainy reveal that gradually
 * settles, evoking a powerpoint dissolve rather than a flat fade. Also
 * exposes an imperative `exit()` for symmetrical dissolve-out before
 * navigation.
 */
export function SoftDissolve({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const [grain, setGrain] = useState(true);
  const [exiting, setExiting] = useState(false);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setGrain(false), 820);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => () => {
    if (exitTimer.current) clearTimeout(exitTimer.current);
  }, []);

  const exit = useCallback<ExitFn>((after) => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      after();
      return;
    }
    setGrain(true);
    setExiting(true);
    exitTimer.current = setTimeout(() => after(), 460);
  }, []);

  return (
    <SoftDissolveContext.Provider value={{ exit }}>
      <div
        className={cn(
          "relative",
          exiting ? "soft-dissolve-out" : "soft-dissolve",
          className,
        )}
      >
        {grain && <span className="soft-dissolve-grain" aria-hidden />}
        {children}
      </div>
    </SoftDissolveContext.Provider>
  );
}
