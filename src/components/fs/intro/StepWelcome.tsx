import { ArrowRight } from "lucide-react";

export function StepWelcome({ onStart, onSkip }: { onStart: () => void; onSkip: () => void }) {
  return (
    <div className="space-y-10 animate-in fade-in zoom-in-95 duration-500 text-center">
      <div className="inline-flex items-center gap-2 text-[10px] tracking-[0.3em] text-foreground/40 lowercase">
        <span className="size-1.5 rounded-full bg-accent animate-pulse" />
        <span className="font-semibold text-foreground/60">fiction</span>streams
      </div>

      <div className="space-y-5">
        <h1 className="font-serif text-[34px] leading-[1.1] lowercase text-pretty">
          welcome to <span className="text-foreground">fictionStreams</span>.
        </h1>
        <p className="font-serif text-[19px] leading-snug lowercase text-foreground/70">
          where you can read{" "}
          <span className="inline-flex items-baseline gap-1.5">
            <span className="relative">
              live
              <span className="absolute -left-3 top-1.5 size-1.5 rounded-full bg-accent animate-pulse" />
            </span>{" "}
            stories.
          </span>
        </p>
        <p className="font-serif text-[19px] leading-snug lowercase text-foreground/70">
          and you can join and decide the fate of your favourite stories.
        </p>
      </div>

      <div className="space-y-3 pt-2">
        <button
          onClick={onStart}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-foreground text-background text-[12px] tracking-widest uppercase font-medium hover:opacity-90 transition-opacity"
        >
          learn how it works
          <ArrowRight className="size-3.5" />
        </button>
        <div>
          <button
            onClick={onSkip}
            className="text-[11px] text-foreground/40 hover:text-foreground/70 lowercase"
          >
            skip intro
          </button>
        </div>
      </div>
    </div>
  );
}
