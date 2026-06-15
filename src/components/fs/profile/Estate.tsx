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
  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span className="text-accent text-lg">★</span>
        <span className="font-serif text-4xl tabular-nums text-foreground/90">
          {balance.toLocaleString()}
        </span>
        <span className="text-[11px] text-foreground/40 lowercase">available</span>
      </div>
      {pending > 0 && (
        <div className="mt-1 text-[11px] text-foreground/45 lowercase tabular-nums">
          {pending.toLocaleString()} ★ pending in live stakes
        </div>
      )}
      {onAddCredits && (
        <button
          onClick={onAddCredits}
          className="mt-2 text-[11px] text-accent hover:opacity-80 lowercase"
        >
          + add credits
        </button>
      )}

      {(lifetimeEarned > 0 || lifetimeLost > 0) && (
        <div className="mt-4 pt-3 border-t border-foreground/5 text-[10px] text-foreground/45 lowercase tabular-nums flex items-center gap-3">
          <span>lifetime</span>
          <span className="text-emerald-600/80">+{lifetimeEarned.toLocaleString()}</span>
          <span className="text-foreground/35">−{lifetimeLost.toLocaleString()}</span>
        </div>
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

