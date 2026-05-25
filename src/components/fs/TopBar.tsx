import { SeasonSwitcher } from "./SeasonSwitcher";

export function TopBar() {
  return (
    <nav className="sticky top-0 z-20 flex justify-center py-4 bg-background/80 backdrop-blur-sm">
      <div className="w-full max-w-[480px] px-6 flex items-center justify-between">
        <SeasonSwitcher />
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full ring-1 ring-foreground/5 bg-foreground/[0.02]">
          <span className="text-[11px] font-medium">1,240</span>
          <span className="text-[10px] text-accent">★</span>
        </div>
      </div>
    </nav>
  );
}
