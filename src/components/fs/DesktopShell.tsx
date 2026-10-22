import type { ReactNode } from "react";

/**
 * DesktopShell — 3-column grid that activates at lg (≥1024px).
 *
 * On mobile/tablet, only `center` renders, with rails collapsed.
 * The center slot keeps its own `max-w-[…] mx-auto` so the reading measure
 * never changes.
 *
 * Rails are sticky beneath whatever sticky header the route owns, so callers
 * can pass any top offset via `railTopClassName` (defaults to `top-20`).
 */
export function DesktopShell({
  left,
  center,
  right,
  railTopClassName = "top-20",
}: {
  left?: ReactNode;
  center: ReactNode;
  right?: ReactNode;
  railTopClassName?: string;
}) {
  return (
    <div className="lg:grid lg:grid-cols-[280px_minmax(0,1fr)_320px] lg:gap-8 lg:max-w-[1280px] lg:mx-auto lg:px-6">
      {left ? (
        <aside className="hidden lg:block">
          <div className={`sticky ${railTopClassName} max-h-[calc(100vh-6rem)] overflow-y-auto no-scrollbar py-6 pr-2`}>
            {left}
          </div>
        </aside>
      ) : (
        <div className="hidden lg:block" />
      )}

      <div className="min-w-0">{center}</div>

      {right ? (
        <aside className="hidden lg:block">
          <div className={`sticky ${railTopClassName} max-h-[calc(100vh-6rem)] overflow-y-auto no-scrollbar py-6 pl-2`}>
            {right}
          </div>
        </aside>
      ) : (
        <div className="hidden lg:block" />
      )}
    </div>
  );
}

export function RailSection({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <section className="mb-8">
      <h3 className="text-[10px] tracking-widest text-foreground/30 uppercase mb-3">
        {label}
      </h3>
      {children}
    </section>
  );
}
