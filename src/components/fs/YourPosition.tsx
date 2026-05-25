import { useWallet } from "@/lib/use-wallet";
import { useFsUi } from "./FsUiContext";

export function YourPosition({ storyId }: { storyId: string }) {
  const { user, openWallet } = useFsUi();
  const { positionFor } = useWallet();
  if (!user) return null;

  const positions = positionFor(storyId);
  const total = positions.reduce((s, p) => s + p.amount, 0);

  if (positions.length === 0) {
    return (
      <div className="rounded-2xl ring-1 ring-foreground/5 bg-foreground/[0.015] p-4 text-[12px] text-foreground/55 lowercase">
        you haven't staked this round. pick a proposal below to back it.
      </div>
    );
  }

  return (
    <div className="rounded-2xl ring-1 ring-accent/30 bg-accent/5 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] tracking-widest text-foreground/40 uppercase">your position</span>
        <button
          onClick={openWallet}
          className="text-[10px] lowercase text-foreground/50 hover:text-foreground transition-colors"
        >
          open wallet →
        </button>
      </div>
      <div className="space-y-2">
        {positions.map((p) => {
          // mock projected payout: 2x stake if it wins, scaled by stake share
          const share = total > 0 ? p.amount / total : 0;
          const projected = Math.round(p.amount * (1.8 + share));
          return (
            <div key={p.id} className="space-y-1">
              <p className="font-serif text-[13px] text-foreground/80 leading-snug line-clamp-2">
                {p.text}
              </p>
              <div className="h-0.5 rounded-full bg-foreground/5 overflow-hidden">
                <div
                  className="h-full bg-accent rounded-full transition-all"
                  style={{ width: `${Math.max(8, share * 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] tabular-nums">
                <span className="text-foreground/55 lowercase">staked {p.amount} ★</span>
                <span className="text-accent lowercase">est. payout {projected} ★</span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="text-[10px] text-foreground/35 lowercase italic pt-1 border-t border-foreground/5">
        payouts settle when the round closes.
      </div>
    </div>
  );
}
