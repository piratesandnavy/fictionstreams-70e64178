import { useWallet } from "@/lib/use-wallet";
import { useFsUi } from "./FsUiContext";

type Grouped = {
  branchId: string;
  text: string;
  amount: number;
  count: number;
};

export function YourPosition({
  storyId,
  hasProposals = true,
}: {
  storyId: string;
  hasProposals?: boolean;
}) {
  const { user, openWallet } = useFsUi();
  const { positionFor } = useWallet();
  if (!user) return null;

  const positions = positionFor(storyId);

  // Group repeat stakes on the same branch into one row.
  const grouped: Grouped[] = [];
  const idx = new Map<string, number>();
  for (const p of positions) {
    const bid = p.branchId ?? p.id;
    const existing = idx.get(bid);
    if (existing != null) {
      grouped[existing].amount += p.amount;
      grouped[existing].count += 1;
    } else {
      idx.set(bid, grouped.length);
      grouped.push({ branchId: bid, text: p.text, amount: p.amount, count: 1 });
    }
  }
  const total = grouped.reduce((s, g) => s + g.amount, 0);

  if (grouped.length === 0) {
    return (
      <div className="rounded-2xl ring-1 ring-foreground/10 bg-foreground/[0.025] p-4 text-[12px] text-foreground/55 lowercase">
        {hasProposals
          ? "you haven't staked this round. pick a proposal below to back it."
          : "no branches yet — be the first to shape what happens next."}
      </div>
    );
  }


  return (
    <div className="rounded-2xl ring-1 ring-foreground/15 bg-foreground/[0.04] border-l-2 border-accent p-4 pl-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] tracking-widest text-foreground/50 uppercase">your position</span>
        <button
          onClick={openWallet}
          className="text-[10px] lowercase text-foreground/50 hover:text-foreground transition-colors"
        >
          open wallet →
        </button>
      </div>
      <div className="space-y-2.5">
        {grouped.map((g) => {
          const share = total > 0 ? g.amount / total : 0;
          const projected = Math.round(g.amount * (1.8 + share));
          return (
            <div key={g.branchId} className="space-y-1">
              <p className="font-serif text-[13px] text-foreground/85 leading-snug line-clamp-2">
                {g.text}
              </p>
              <div className="h-0.5 rounded-full bg-foreground/5 overflow-hidden">
                <div
                  className="h-full bg-accent rounded-full transition-all"
                  style={{ width: `${Math.max(8, share * 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] tabular-nums">
                <span className="text-foreground/55 lowercase">
                  staked {g.amount} ★
                  {g.count > 1 && (
                    <span className="ml-1.5 text-foreground/40">· ×{g.count} stakes</span>
                  )}
                </span>
                <span className="text-accent lowercase">est. payout {projected} ★</span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="text-[10px] text-foreground/40 lowercase italic pt-1 border-t border-foreground/10">
        payouts settle when the round closes.
      </div>
    </div>
  );
}
