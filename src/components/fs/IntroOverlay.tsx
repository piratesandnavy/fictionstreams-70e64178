import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { stories } from "@/lib/mock-stories";
import { useFsUi } from "./FsUiContext";
import { X, ChevronLeft } from "lucide-react";
import { StepWelcome } from "./intro/StepWelcome";
import { StepHook } from "./intro/StepHook";
import { StepLoop } from "./intro/StepLoop";
import { StepStake } from "./intro/StepStake";
import { StepWallet } from "./intro/StepWallet";
import { StepPick } from "./intro/StepPick";
import { Payoff } from "./intro/Payoff";

const KEY = "fs_intro_v3";
const LEGACY_KEYS = ["fs_intro_v2", "fs_seen_intro"];
// 0 = welcome, 1..5 = steps, 6 = payoff
const TOTAL_STEPS = 7;
const STEP_LABELS = ["intro", "rounds", "stake", "wallet", "pick"];

export function IntroOverlay() {
  const navigate = useNavigate();
  const { introOpen, closeIntro, openIntro } = useFsUi();
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [demoChoice, setDemoChoice] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const seen = localStorage.getItem(KEY) || LEGACY_KEYS.some((k) => localStorage.getItem(k));
    if (!seen) openIntro();
  }, [openIntro]);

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

  const pickedStory = picked ? stories.find((s) => s.id === picked) : null;

  const goTo = (id: string) => {
    dismiss();
    navigate({ to: "/s/$storyId", params: { storyId: id } });
  };

  const next = () => {
    if (step < TOTAL_STEPS - 1) setStep((s) => s + 1);
  };
  const back = () => setStep((s) => Math.max(0, s - 1));

  // step indices: 0 welcome, 1 hook, 2 loop, 3 stake, 4 wallet, 5 pick, 6 payoff
  const canAdvance =
    step === 3 ? !!demoChoice : step === 5 ? !!picked : true;

  const nextLabel =
    step === 1
      ? "show me how"
      : step === 2
        ? "got it"
        : step === 3
          ? demoChoice
            ? "next"
            : "pick one"
          : step === 4
            ? "next"
            : step === 5
              ? picked
                ? "let's go"
                : "pick a season"
              : "open";

  const showChrome = step !== 0 && step !== TOTAL_STEPS - 1;

  return (
    <div className="fixed inset-0 z-[60] bg-background/95 backdrop-blur-md animate-in fade-in duration-300 flex flex-col">
      <button
        onClick={dismiss}
        className="absolute top-5 right-5 size-8 rounded-full hover:bg-foreground/5 flex items-center justify-center text-foreground/40 hover:text-foreground/80 transition-colors z-10"
        aria-label="skip intro"
      >
        <X className="size-4" />
      </button>

      <div className="flex-1 flex items-center justify-center px-6 py-10 overflow-y-auto">
        <div className="w-full max-w-sm space-y-6">
          {/* progress */}
          {showChrome && (
            <div className="flex items-center gap-1.5">
              {STEP_LABELS.map((label, i) => {
                const idx = i + 1; // step indices for the 5 tour steps
                return (
                  <div
                    key={label}
                    title={label}
                    className={cn(
                      "h-0.5 flex-1 rounded-full transition-all duration-500",
                      idx < step
                        ? "bg-foreground/70"
                        : idx === step
                          ? "bg-accent"
                          : "bg-foreground/10",
                    )}
                  />
                );
              })}
            </div>
          )}

          {step === 0 && <StepWelcome onStart={next} onSkip={dismiss} />}
          {step === 1 && <StepHook />}
          {step === 2 && <StepLoop />}
          {step === 3 && <StepStake demoChoice={demoChoice} onPick={setDemoChoice} />}
          {step === 4 && <StepWallet />}
          {step === 5 && <StepPick picked={picked} onPick={setPicked} />}
          {step === 6 && (
            <Payoff
              pickedTitle={pickedStory?.title ?? null}
              onOpen={() => (picked ? goTo(picked) : dismiss())}
              onBrowse={() => {
                dismiss();
                navigate({ to: "/" });
              }}
            />
          )}

          {showChrome && (
            <div className="flex items-center justify-between pt-1">
              {step > 1 ? (
                <button
                  onClick={back}
                  className="inline-flex items-center gap-1 text-[11px] text-foreground/50 hover:text-foreground/80 lowercase transition-colors"
                >
                  <ChevronLeft className="size-3" /> back
                </button>
              ) : (
                <button
                  onClick={back}
                  className="inline-flex items-center gap-1 text-[11px] text-foreground/40 hover:text-foreground/70 lowercase transition-colors"
                >
                  <ChevronLeft className="size-3" /> welcome
                </button>
              )}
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
                {nextLabel}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
