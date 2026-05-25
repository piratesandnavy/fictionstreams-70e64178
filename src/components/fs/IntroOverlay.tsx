import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const CARDS = [
  {
    headline: "every line written by a reader.",
    sub: "like @mira, @nyx, @ghost_. real people, 280 characters at a time.",
  },
  {
    headline: "stake ★ on what happens next.",
    sub: "vote on pending branches. winners become canon. backers earn.",
  },
  {
    headline: "this is season 01.",
    sub: "it ends when the story does. then we start another.",
  },
];

const KEY = "fs_seen_intro";

export function IntroOverlay() {
  const [step, setStep] = useState(0);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!localStorage.getItem(KEY)) setShow(true);
  }, []);

  if (!show) return null;

  const dismiss = () => {
    localStorage.setItem(KEY, "1");
    setShow(false);
  };

  const next = () => {
    if (step < CARDS.length - 1) setStep((s) => s + 1);
    else dismiss();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex flex-col items-center justify-center px-8 animate-in fade-in duration-500"
      onClick={next}
    >
      <button
        onClick={(e) => {
          e.stopPropagation();
          dismiss();
        }}
        className="absolute top-6 right-6 text-[11px] text-foreground/40 hover:text-foreground/70 lowercase"
      >
        skip
      </button>

      <div className="max-w-sm text-center space-y-4">
        <div className="text-[10px] tracking-[0.2em] text-foreground/30 uppercase">
          {step + 1} / {CARDS.length}
        </div>
        <h2 className="font-serif text-3xl leading-tight lowercase text-pretty">
          {CARDS[step].headline}
        </h2>
        <p className="text-[14px] text-foreground/55 lowercase leading-relaxed text-pretty">
          {CARDS[step].sub}
        </p>
      </div>

      <div className="absolute bottom-10 flex flex-col items-center gap-4">
        <div className="flex gap-1.5">
          {CARDS.map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-1 rounded-full transition-all",
                i === step ? "w-6 bg-foreground/60" : "w-1.5 bg-foreground/15",
              )}
            />
          ))}
        </div>
        <div className="text-[11px] text-foreground/40 lowercase">
          tap to continue →
        </div>
      </div>
    </div>
  );
}
