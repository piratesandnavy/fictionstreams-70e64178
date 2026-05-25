export function TopBar() {
  return (
    <nav className="sticky top-0 z-20 flex justify-center py-4 bg-background/80 backdrop-blur-sm">
      <div className="w-full max-w-[480px] px-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="size-2 rounded-full bg-accent animate-pulse" />
          <span className="text-[11px] tracking-wider text-foreground/40 lowercase">
            season 01: the neon drift
          </span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full ring-1 ring-foreground/5 bg-foreground/[0.02]">
          <span className="text-[11px] font-medium">1,240</span>
          <span className="text-[10px] text-accent">★</span>
        </div>
      </div>
    </nav>
  );
}
