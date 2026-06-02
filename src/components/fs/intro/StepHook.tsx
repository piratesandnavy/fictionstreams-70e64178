import { Sparkles } from "lucide-react";

export function StepHook() {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="inline-flex items-center gap-1.5 text-[10px] tracking-widest text-accent lowercase">
        <Sparkles className="size-3" /> step 01 · what this is
      </div>
      <h2 className="font-serif text-[28px] leading-[1.15] lowercase text-pretty">
        a story written one line at a time, by everyone reading it.
      </h2>
      <p className="text-[13px] text-foreground/55 lowercase leading-relaxed">
        no AI. no single author. 280 characters per beat. the readers vote on what
        becomes canon — then write the next beat together.
      </p>

      {/* animated beat thread */}
      <div className="space-y-2 mt-2">
        <BeatRow delay="delay-100" handle="@mira" text="the static on the radio didn't sound like noise anymore." />
        <BeatRow indent={4} delay="delay-300" handle="@0xlyra · canon" text="i turned the dial, but the breath followed me." />
        <BeatRow indent={8} delay="delay-500" handle="@vance · canon" text="i pulled over. the dial kept turning on its own." />
        <div
          className="ml-12 p-3 rounded-xl bg-accent/5 ring-1 ring-accent/30 animate-in fade-in slide-in-from-bottom-2 duration-500 delay-700 fill-mode-both"
        >
          <div className="text-[9px] text-accent lowercase mb-1 flex items-center gap-1.5">
            you
            <span className="inline-block w-px h-2.5 bg-accent animate-pulse" />
          </div>
          <p className="font-serif text-[13px] italic text-foreground/40 leading-snug">
            write what happens next…
          </p>
        </div>
      </div>
    </div>
  );
}

function BeatRow({
  handle,
  text,
  indent = 0,
  delay = "",
}: {
  handle: string;
  text: string;
  indent?: number;
  delay?: string;
}) {
  const ml = indent === 0 ? "" : indent === 4 ? "ml-4" : "ml-8";
  return (
    <div
      className={`${ml} p-3 rounded-xl bg-foreground/[0.03] ring-1 ring-foreground/5 animate-in fade-in slide-in-from-bottom-2 duration-500 ${delay} fill-mode-both`}
    >
      <div className="text-[9px] text-foreground/35 lowercase mb-1">{handle}</div>
      <p className="font-serif text-[13px] italic text-foreground/80 leading-snug">{text}</p>
    </div>
  );
}
