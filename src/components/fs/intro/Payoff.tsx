import { ArrowRight } from "lucide-react";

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
    <div className="space-y-8 animate-in fade-in duration-300 text-center">
      <div className="flex items-center justify-center">
        <svg viewBox="0 0 160 80" className="w-40 h-20 text-ink" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M10 60 Q 40 30 80 30 Q 120 30 150 60" />
          <path d="M80 30 L 80 12" />
          <path d="M76 16 L 80 12 L 84 16" />
          <circle cx="10" cy="60" r="2" fill="currentColor" />
          <circle cx="80" cy="30" r="2.5" fill="currentColor" />
          <circle cx="150" cy="60" r="2" fill="currentColor" />
        </svg>
      </div>

      <div className="space-y-3">
        <div className="text-[10px] tracking-[0.4em] uppercase text-ink/40">
          coda
        </div>
        <h2 className="font-serif text-[40px] leading-[1.05] text-ink text-balance">
          {pickedTitle ? "Your season is open." : "You're in."}
        </h2>
        <p className="font-serif italic text-[16px] leading-snug text-ink/65 text-balance px-4">
          {pickedTitle
            ? <>&ldquo;{pickedTitle}&rdquo; is live. Readers will start proposing the next beat the moment they arrive.</>
            : "Your wallet is loaded. One round is closing soon."}
        </p>
      </div>

      <div className="border-y-2 border-ink py-3 flex items-baseline justify-between text-left max-w-xs mx-auto">
        <span className="text-[10px] tracking-[0.3em] uppercase text-ink/55">
          starting balance
        </span>
        <span className="font-serif text-3xl text-ink tabular-nums">
          1,240 <span className="text-ink/60">★</span>
        </span>
      </div>

      <div className="flex flex-col items-center gap-3 pt-2">
        <button
          onClick={onOpen}
          className="inline-flex items-center gap-2 px-7 py-3 border border-ink bg-ink text-paper text-[11px] tracking-[0.25em] uppercase font-medium hover:bg-paper hover:text-ink transition-colors"
        >
          {pickedTitle ? "open my story" : "start reading"}
          <ArrowRight className="size-3.5" />
        </button>
        <button
          onClick={onBrowse}
          className="text-[11px] text-ink/45 hover:text-ink/80 italic"
        >
          browse all stories instead
        </button>
      </div>
    </div>
  );
}
