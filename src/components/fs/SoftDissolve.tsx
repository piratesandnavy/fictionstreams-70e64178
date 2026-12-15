import { createContext, useCallback, useContext, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type ExitFn = (after: () => void) => void;

const SoftDissolveContext = createContext<{ exit: ExitFn } | null>(null);

export function useSoftDissolveExit(): ExitFn {
  const ctx = useContext(SoftDissolveContext);
  return ctx?.exit ?? ((after) => after());
}

/**
 * Layout and legacy navigation context. The stable root shell owns the only
 * transition; navigation starts immediately without fading the source away.
 */
export function SoftDissolve({ children, className }: { children: ReactNode; className?: string }) {
  const exit = useCallback<ExitFn>((after) => {
    after();
  }, []);

  return (
    <SoftDissolveContext.Provider value={{ exit }}>
      <div className={cn("relative", className)}>{children}</div>
    </SoftDissolveContext.Provider>
  );
}
