import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { stories } from "@/lib/mock-stories";
import { useFsUi } from "./FsUiContext";
import { X, Sparkles, Zap, BookOpen } from "lucide-react";

const KEY = "fs_intro_v2";
const LEGACY_KEY = "fs_seen_intro";

export function IntroOverlay() {
  const navigate = useNavigate();
  const { introOpen, closeIntro, openIntro } = useFsUi();
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [demoChoice, setDemoChoice] = useState<string | null>(null);

  // auto-open on first visit
  useEffect(() => {
    if (typeof window === "undefined") return;
    const seen = localStorage.getItem(KEY) || localStorage.getItem(LEGACY_KEY);
    if (!seen) openIntro();
  }, [openIntro]);

  // reset state when opening
  useEffect(() => {
    if (introOpen) {
      setStep(0);
      setPicked(null);
      setDemoChoice(null);
    }
  }, [introOpen]);

  if (!introOpen) return null;

  const dismiss = () => {
    if (typeof window !== "undefined") localStorage.setItem(KEY, "1");
    closeIntro();
  };

  const next = () => {
    if (step < 2) setStep((s) => s + 1);
    else {
      dismiss();
      if (picked) navigate({ to: "/s/$storyId", params: { storyId: picked } });
    }
  };

  const canAdvance = step === 1 ? !!demoChoice : true;

  return (
    <div className="fixed inset-0 z-[60] bg-background/95 backdrop-blur-md animate-in fade-in duration-300 flex flex-col">
      <button
        onClick={dismiss}
        className="absolute top-5 right-5 size-8 rounded-full hover:bg-foreground/5 flex items-center justify-center text-foreground/40 hover:text-foreground/80 transition-colors"
        aria-label="skip intro"
      >
        <X className="size-4" />
      </button>

      <div className="flex-1 flex items-center justify-center px-6 py-12 overflow-y-auto">
        <div className="w-full max-w-sm space-y-7">
          {/* progress */}
          <div className="flex items-center gap-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={cn(
                  "h-0.5 flex-1 rounded-full transition-all duration-500",
                  i <= step ? "bg-foreground/70" : "bg-foreground/10",
                )}
              />
            ))}
          </div>

          {step === 0 && <StepOne />}
          {step === 1 && (
            <StepTwo demoChoice={demoChoice} onPick={setDemoChoice} />
          )}
          {step === 2 && <StepThree picked={picked} onPick={setPicked} />}

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={dismiss}
              className="text-[11px] text-foreground/40 hover:text-foreground/70 lowercase"
            >
              skip
            </button>
            <button
              onClick={next}
              disabled={!canAdvance}
              className={cn(
                "px-5 py-2 rounded-full text-[12px] lowercase font-medium transition-all",
                canAdvance
                  ? "bg-foreground text-background hover:opacity-90"
                  : "bg-foreground/10 text-foreground/30 cursor-not-allowed",
              )}
            >
              {step < 2 ? "next" : picked ? "open story" : "start reading"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StepOne() {
  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-right-3 duration-400">
      <div className="inline-flex items-center gap-1.5 text-[10px] tracking-widest text-accent lowercase">
        <Sparkles className="size-3" /> step 01
      </div>
      <h2 className="font-serif text-3xl leading-tight lowercase text-pretty">
        every line is written by a reader.
      </h2>
      <p className="text-[13px] text-foreground/55 lowercase leading-relaxed">
        stories grow one beat at a time. 280 characters. real people. no AI.
      </p>

      {/* mini story preview */}
      <div className="space-y-2 mt-3">
        <div className="p-3 rounded-xl bg-foreground/[0.03] ring-1 ring-foreground/5">
          <div className="text-[9px] text-foreground/35 lowercase mb-1">@mira</div>
          <p className="font-serif text-[13px] italic text-foreground/80 leading-snug">
            the static on the radio didn't sound like noise anymore...
          </p>
        </div>
        <div className="ml-4 p-3 rounded-xl bg-foreground/[0.03] ring-1 ring-foreground/5">
          <div className="text-[9px] text-foreground/35 lowercase mb-1">@0xlyra · canon</div>
          <p className="font-serif text-[13px] italic text-foreground/80 leading-snug">
            i turned the dial, but the breath followed me...
          </p>
        </div>
        <div className="ml-8 p-3 rounded-xl bg-accent/5 ring-1 ring-accent/20">
          <div className="text-[9px] text-accent lowercase mb-1">your turn?</div>
          <p className="font-serif text-[13px] italic text-foreground/40 leading-snug">
            write what happens next...
          </p>
        </div>
      </div>
    </div>
  );
}

function StepTwo({
  demoChoice,
  onPick,
}: {
  demoChoice: string | null;
  onPick: (id: string) => void;
}) {
  const options = [
    { id: "a", text: "she pressed play. the tape recorded over itself.", stake: 240, pct: 62 },
    { id: "b", text: "the radio whispered her mother's name.", stake: 95, pct: 24 },
    { id: "c", text: "she threw the radio into the river.", stake: 55, pct: 14 },
  ];
  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-right-3 duration-400">
      <div className="inline-flex items-center gap-1.5 text-[10px] tracking-widest text-accent lowercase">
        <Zap className="size-3" /> step 02
      </div>
      <h2 className="font-serif text-3xl leading-tight lowercase text-pretty">
        stake ★ on what happens next.
      </h2>
      <p className="text-[13px] text-foreground/55 lowercase leading-relaxed">
        pick a proposal to back. winners become canon. backers earn. try it:
      </p>

      <div className="space-y-1.5 mt-3">
        {options.map((o) => {
          const active = demoChoice === o.id;
          return (
            <button
              key={o.id}
              onClick={() => onPick(o.id)}
              className={cn(
                "w-full text-left p-3 rounded-xl ring-1 transition-all",
                active
                  ? "ring-accent/50 bg-accent/5"
                  : "ring-foreground/10 hover:ring-foreground/25 bg-foreground/[0.02]",
              )}
            >
              <p className="font-serif text-[13px] italic text-foreground/85 leading-snug">
                {o.text}
              </p>
              <div className="flex items-center gap-2 mt-2 text-[10px] text-foreground/45 lowercase tabular-nums">
                <span>{o.stake} ★ staked</span>
                <span>·</span>
                <span>{o.pct}%</span>
                {active && (
                  <span className="ml-auto text-accent">backed →</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {demoChoice && (
        <p className="text-[11px] text-foreground/45 lowercase italic animate-in fade-in duration-300">
          nice. in a real round, you'd stake 5–200 ★ on this beat.
        </p>
      )}
    </div>
  );
}

function StepThree({
  picked,
  onPick,
}: {
  picked: string | null;
  onPick: (id: string) => void;
}) {
  const starters = stories.filter((s) => s.status !== "ended").slice(0, 3);
  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-right-3 duration-400">
      <div className="inline-flex items-center gap-1.5 text-[10px] tracking-widest text-accent lowercase">
        <BookOpen className="size-3" /> step 03
      </div>
      <h2 className="font-serif text-3xl leading-tight lowercase text-pretty">
        pick a season to start with.
      </h2>
      <p className="text-[13px] text-foreground/55 lowercase leading-relaxed">
        each one ends when the story does. then we start another.
      </p>

      <div className="space-y-2 mt-3">
        {starters.map((s) => {
          const active = picked === s.id;
          return (
            <button
              key={s.id}
              onClick={() => onPick(s.id)}
              className={cn(
                "w-full text-left p-3 rounded-xl ring-1 transition-all flex gap-3 items-center",
                active
                  ? "ring-accent/50 bg-accent/5"
                  : "ring-foreground/10 hover:ring-foreground/25 bg-foreground/[0.02]",
              )}
            >
              <div className={cn("size-12 rounded-lg bg-gradient-to-br shrink-0", s.gradient)} />
              <div className="min-w-0 flex-1">
                <div className="font-serif text-base lowercase truncate">{s.title}</div>
                <div className="text-[11px] text-foreground/50 lowercase truncate">
                  {s.tagline}
                </div>
              </div>
              {active && <span className="text-[10px] text-accent lowercase shrink-0">picked</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
