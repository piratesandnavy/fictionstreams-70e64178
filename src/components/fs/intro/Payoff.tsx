import { Check, ArrowRight } from "lucide-react";

export function Payoff({
  pickedTitle,
  onOpen,
  onBrowse,
}: {
  pickedTitle: string | null;
  onOpen: () => void;
  onBrowse: () => void;
}) {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500 text-center">
      <div className="mx-auto size-14 rounded-full bg-emerald-500/10 ring-1 ring-emerald-500/30 flex items-center justify-center">
        <Check className="size-6 text-emerald-500" />
      </div>
      <div className="space-y-2">
        <h2 className="font-serif text-[28px] leading-[1.15] lowercase text-pretty">
          you're in.
        </h2>
        <p className="text-[13px] text-foreground/55 lowercase leading-relaxed">
          your wallet is loaded. one round is closing soon. one more is waiting on your line.
        </p>
      </div>

      <div className="p-4 rounded-2xl ring-1 ring-foreground/10 bg-foreground/[0.02] space-y-1">
        <div className="text-[10px] text-foreground/45 lowercase">starting balance</div>
        <div className="flex items-baseline justify-center gap-1.5">
          <span className="font-serif text-3xl tabular-nums">1,240</span>
          <span className="text-accent">★</span>
        </div>
      </div>

      <div className="flex flex-col gap-2 pt-2">
        <button
          onClick={onOpen}
          className="w-full inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-full bg-foreground text-background text-[13px] lowercase font-medium hover:opacity-90 transition"
        >
          {pickedTitle ? `open ${pickedTitle}` : "start reading"}
          <ArrowRight className="size-3.5" />
        </button>
        <button
          onClick={onBrowse}
          className="w-full px-5 py-2.5 rounded-full text-[12px] text-foreground/60 hover:text-foreground lowercase transition"
        >
          browse all stories instead
        </button>
      </div>
    </div>
  );
}
