import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { useFsUi } from "./FsUiContext";
import { X, ChevronLeft } from "lucide-react";
import { StepWelcome } from "./intro/StepWelcome";
import { StepLoop } from "./intro/StepLoop";
import { StepStake } from "./intro/StepStake";
import { StepHandle } from "./intro/StepHandle";
import { StepFirstStory, type FirstStoryResult } from "./intro/StepFirstStory";
import { Payoff } from "./intro/Payoff";

const KEY = "fs_intro_v5";
const LEGACY_KEYS = ["fs_intro_v4", "fs_intro_v3", "fs_intro_v2", "fs_seen_intro"];

// step indices: 0 welcome · 1 loop · 2 stake · 3 wallet+handle · 4 first-story · 5 payoff
const TOTAL_STEPS = 6;

export function IntroOverlay() {
  const navigate = useNavigate();
  const { introOpen, closeIntro, openIntro, user } = useFsUi();
  const [step, setStep] = useState(0);
  const [demoChoice, setDemoChoice] = useState<string | null>(null);
  const [handleReady, setHandleReady] = useState(false);
  const [created, setCreated] = useState<FirstStoryResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Auto-open on first visit only.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const seen = localStorage.getItem(KEY) || LEGACY_KEYS.some((k) => localStorage.getItem(k));
    if (!seen) openIntro();
  }, [openIntro]);

  // Reset on each open — onboarding restarts from page one.
  useEffect(() => {
    if (!introOpen) return;
    setStep(0);
    setDemoChoice(null);
    setCreated(null);
    setSubmitting(false);
  }, [introOpen]);

  if (!introOpen) return null;

  const dismiss = () => {
    if (typeof window !== "undefined") localStorage.setItem(KEY, "1");
    closeIntro();
  };

  const next = () => {
    if (step < TOTAL_STEPS - 1) setStep((s) => s + 1);
  };
  const back = () => setStep((s) => Math.max(0, s - 1));

  const goToStory = (id: string) => {
    dismiss();
    navigate({ to: "/s/$storyId", params: { storyId: id } });
  };

  // Auto-advance to payoff once the story is created.
  useEffect(() => {
    if (created && step === 4) setStep(5);
  }, [created, step]);

  // Gates:
  //  step 2 (stake) needs a demo pick
  //  step 3 (wallet+handle) needs a valid handle or signed-in user
  //  step 4 (first-story) advances via the form's own submit -> created
  const canAdvance =
    step === 2 ? !!demoChoice :
    step === 3 ? handleReady || !!user :
    step === 4 ? false : // forced — submit publishes & jumps to payoff
    true;

  const nextLabel =
    step === 0 ? "begin" :
    step === 1 ? "i see how" :
    step === 2 ? demoChoice ? "next" : "pick one" :
    step === 3 ? (handleReady || user) ? "this is me" : "pick a handle" :
    step === 4 ? "publish below" :
    "open";

  const showChrome = step !== 0 && step !== TOTAL_STEPS - 1;

  return (
    <div
      className="fixed inset-0 z-[60] animate-in fade-in duration-300 flex flex-col"
      style={{ background: "#f5f1e8", color: "#1a1a17" }}
    >
      {/* Hairline progress — silent. 0 on welcome, full on payoff. */}
      <div className="absolute top-0 left-0 right-0 h-px bg-ink/10">
        <div
          className="h-full bg-ink transition-all duration-500"
          style={{ width: `${(step / (TOTAL_STEPS - 1)) * 100}%` }}
        />
      </div>

      <button
        onClick={dismiss}
        className="absolute top-4 right-4 size-8 rounded-full hover:bg-ink/5 flex items-center justify-center text-ink/40 hover:text-ink/80 transition-colors z-10"
        aria-label="close"
      >
        <X className="size-4" />
      </button>

      <div className="flex-1 flex items-center justify-center px-6 py-12 overflow-y-auto">
        <div className={cn("w-full", step === 4 ? "max-w-2xl" : "max-w-md")}>
          {step === 0 && <StepWelcome onStart={next} onSkip={dismiss} />}
          {step === 1 && <StepLoop />}
          {step === 2 && <StepStake demoChoice={demoChoice} onPick={setDemoChoice} />}
          {step === 3 && <StepHandle onReadyChange={setHandleReady} />}
          {step === 4 && (
            <StepFirstStory
              onCreated={(s) => setCreated(s)}
              busyChange={setSubmitting}
            />
          )}
          {step === 5 && (
            <Payoff
              pickedTitle={created?.title ?? null}
              onOpen={() => (created ? goToStory(created.id) : dismiss())}
              onBrowse={() => {
                dismiss();
                navigate({ to: "/" });
              }}
            />
          )}

          {showChrome && step !== 4 && (
            <div className="flex items-center justify-between pt-10 border-t border-ink/15 mt-10">
              <button
                onClick={back}
                disabled={submitting}
                className="inline-flex items-center gap-1 text-[11px] text-ink/45 hover:text-ink/80 italic transition-colors disabled:opacity-30"
              >
                <ChevronLeft className="size-3" /> back
              </button>
              <button
                onClick={next}
                disabled={!canAdvance}
                className={cn(
                  "px-6 py-2.5 text-[11px] tracking-[0.25em] uppercase font-medium border transition-colors",
                  canAdvance
                    ? "border-ink bg-ink text-paper hover:bg-paper hover:text-ink"
                    : "border-ink/20 text-ink/30 cursor-not-allowed",
                )}
              >
                {nextLabel}
              </button>
            </div>
          )}

          {step === 4 && (
            <div className="pt-6 mt-6 text-center">
              <button
                onClick={back}
                disabled={submitting}
                className="text-[11px] text-ink/40 hover:text-ink/70 italic inline-flex items-center gap-1 disabled:opacity-30"
              >
                <ChevronLeft className="size-3" /> back
              </button>
              <span className="text-ink/20 mx-3">·</span>
              <button
                onClick={dismiss}
                disabled={submitting}
                className="text-[11px] text-ink/40 hover:text-ink/70 italic disabled:opacity-30"
              >
                i&rsquo;ll start a story later
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
