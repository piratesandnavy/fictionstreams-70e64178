import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { stories } from "@/lib/mock-stories";
import { useFsUi } from "./FsUiContext";
import { X, ChevronLeft } from "lucide-react";
import { StepHook } from "./intro/StepHook";
import { StepLoop } from "./intro/StepLoop";
import { StepStake } from "./intro/StepStake";
import { StepWallet } from "./intro/StepWallet";
import { StepPick } from "./intro/StepPick";
import { Payoff } from "./intro/Payoff";

const KEY = "fs_intro_v3";
const LEGACY_KEYS = ["fs_intro_v2", "fs_seen_intro"];
const TOTAL_STEPS = 6; // 0..4 = steps, 5 = payoff

const STEP_LABELS = ["intro", "rounds", "stake", "wallet", "pick", "done"];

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

  const canAdvance =
    step === 2 ? !!demoChoice : step === 4 ? !!picked : true;

  const nextLabel =
    step === 0
      ? "show me how"
      : step === 1
        ? "got it"
        : step === 2
          ? demoChoice
            ? "next"
            : "pick one"
          : step === 3
            ? "next"
            : step === 4
              ? picked
                ? "let's go"
                : "pick a season"
              : "open";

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
          {step < TOTAL_STEPS - 1 && (
            <div className="flex items-center gap-1.5">
              {STEP_LABELS.slice(0, TOTAL_STEPS - 1).map((label, i) => (
                <div
                  key={label}
                  title={label}
                  className={cn(
                    "h-0.5 flex-1 rounded-full transition-all duration-500",
                    i < step
                      ? "bg-foreground/70"
                      : i === step
                        ? "bg-accent"
                        : "bg-foreground/10",
                  )}
                />
              ))}
            </div>
          )}

          {step === 0 && <StepHook />}
          {step === 1 && <StepLoop />}
          {step === 2 && <StepStake demoChoice={demoChoice} onPick={setDemoChoice} />}
          {step === 3 && <StepWallet />}
          {step === 4 && <StepPick picked={picked} onPick={setPicked} />}
          {step === 5 && (
            <Payoff
              pickedTitle={pickedStory?.title ?? null}
              onOpen={() => (picked ? goTo(picked) : dismiss())}
              onBrowse={() => {
                dismiss();
                navigate({ to: "/" });
              }}
            />
          )}

          {step < TOTAL_STEPS - 1 && (
            <div className="flex items-center justify-between pt-1">
              {step > 0 ? (
                <button
                  onClick={back}
                  className="inline-flex items-center gap-1 text-[11px] text-foreground/50 hover:text-foreground/80 lowercase transition-colors"
                >
                  <ChevronLeft className="size-3" /> back
                </button>
              ) : (
                <button
                  onClick={dismiss}
                  className="text-[11px] text-foreground/40 hover:text-foreground/70 lowercase"
                >
                  skip intro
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
