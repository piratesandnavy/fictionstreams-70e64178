export function EstateOwn({
  balance,
  pending,
  lifetimeEarned,
  lifetimeLost,
  onAddCredits,
}: {
  balance: number;
  pending: number;
  lifetimeEarned: number;
  lifetimeLost: number;
  onAddCredits?: () => void;
}) {
  const net = lifetimeEarned - lifetimeLost;
  const total = Math.max(1, balance + pending + lifetimeEarned);
  const w = (n: number) => `${(n / total) * 100}%`;
  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span className="font-serif text-4xl tabular-nums text-foreground/90">
          {net >= 0 ? "+" : ""}
          {net.toLocaleString()}
        </span>
        <span className="text-[11px] text-foreground/40 lowercase">★ lifetime</span>
      </div>
      <div className="mt-3 h-2 rounded-full overflow-hidden bg-foreground/5 flex">
        <span className="block bg-foreground/70" style={{ width: w(balance) }} />
        <span className="block bg-foreground/35" style={{ width: w(pending) }} />
        <span className="block bg-accent" style={{ width: w(lifetimeEarned) }} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-foreground/45 lowercase tabular-nums">
        <span>● {balance.toLocaleString()} available</span>
        <span className="opacity-60">● {pending.toLocaleString()} pending</span>
        <span className="text-accent">● {lifetimeEarned.toLocaleString()} won</span>
      </div>
      {onAddCredits && (
        <button
          onClick={onAddCredits}
          className="mt-3 text-[11px] text-accent hover:opacity-80 lowercase"
        >
          + add credits
        </button>
      )}
    </div>
  );
}

export function EstatePublic({ lifetimeWon }: { lifetimeWon: number }) {
  if (lifetimeWon <= 0) return null;
  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span className="font-serif text-4xl tabular-nums text-foreground/90">
          {lifetimeWon.toLocaleString()}
        </span>
        <span className="text-[11px] text-foreground/40 lowercase">
          ★ lifetime winnings
        </span>
      </div>
    </div>
  );
}
