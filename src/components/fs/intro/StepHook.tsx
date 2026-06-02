import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Beat = { handle: string; text: string };
type Thread = { label: string; beats: Beat[] };

const THREADS: Thread[] = [
  {
    label: "noir",
    beats: [
      { handle: "@mira", text: "the static on the radio didn't sound like noise anymore." },
      { handle: "@0xlyra · canon", text: "i turned the dial, but the breath followed me." },
      { handle: "@vance · canon", text: "i pulled over. the dial kept turning on its own." },
    ],
  },
  {
    label: "sci-fi",
    beats: [
      { handle: "@junewatch", text: "the lighthouse blinked twice, then a third time it shouldn't have." },
      { handle: "@tideforms · canon", text: "the keeper hadn't been human for sixty-two years." },
      { handle: "@orrin · canon", text: "she poured me tea and asked what year i thought it was." },
    ],
  },
  {
    label: "romance",
    beats: [
      { handle: "@petalcode", text: "he left his umbrella. on purpose, i think." },
      { handle: "@nineofcups · canon", text: "i wore it like a coat to the coffee shop on tuesday." },
      { handle: "@halffull · canon", text: "he was already there, ordering for two." },
    ],
  },
];

export function StepHook() {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setIdx((i) => (i + 1) % THREADS.length), 4500);
    return () => clearInterval(id);
  }, [paused]);

  const thread = THREADS[idx];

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

      {/* animated beat thread — rotates between genres */}
      <div className="mt-2">
        <div key={idx} className="space-y-2">
          {thread.beats.map((b, i) => (
            <BeatRow
              key={i}
              handle={b.handle}
              text={b.text}
              indent={i * 4}
              delay={i === 0 ? "delay-100" : i === 1 ? "delay-300" : "delay-500"}
            />
          ))}
        </div>

        {/* indicators */}
        <div className="flex items-center gap-2 mt-4 ml-1">
          {THREADS.map((t, i) => (
            <button
              key={t.label}
              onClick={() => {
                setPaused(true);
                setIdx(i);
              }}
              className="group flex items-center gap-1.5"
              aria-label={`show ${t.label} example`}
            >
              <span
                className={cn(
                  "block h-[2px] rounded-full transition-all",
                  i === idx ? "w-6 bg-accent" : "w-3 bg-foreground/15 group-hover:bg-foreground/30",
                )}
              />
              <span
                className={cn(
                  "text-[9px] tracking-widest uppercase transition-colors",
                  i === idx ? "text-accent" : "text-foreground/35 group-hover:text-foreground/55",
                )}
              >
                {t.label}
              </span>
            </button>
          ))}
        </div>

        <div className="ml-12 mt-3 p-3 rounded-xl bg-accent/5 ring-1 ring-accent/30">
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
