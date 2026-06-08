import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { stories } from "@/lib/mock-stories";
import { useFsUi } from "./FsUiContext";
import { X, ChevronLeft, Check, PenSquare, UserPlus, Coins } from "lucide-react";
import { StepWelcome } from "./intro/StepWelcome";
import { StepHook } from "./intro/StepHook";
import { StepLoop } from "./intro/StepLoop";
import { StepStake } from "./intro/StepStake";
import { StepWallet } from "./intro/StepWallet";
import { StepHandle } from "./intro/StepHandle";
import { StepPick } from "./intro/StepPick";
import { Payoff } from "./intro/Payoff";

const KEY = "fs_intro_v4";
const PROGRESS_KEY = "fs_intro_progress_v1";
const LEGACY_KEYS = ["fs_intro_v3", "fs_intro_v2", "fs_seen_intro"];

// step indices: 0 welcome · 1 hook · 2 loop · 3 stake · 4 wallet · 5 handle · 6 pick · 7 payoff
const TOTAL_STEPS = 8;
const STEP_LABELS = ["intro", "rounds", "stake", "wallet", "handle", "pick"];

export function IntroOverlay() {
  const navigate = useNavigate();
  const { introOpen, closeIntro, openIntro, user } = useFsUi();
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [demoChoice, setDemoChoice] = useState<string | null>(null);
  const [handleReady, setHandleReady] = useState(false);

  // Auto-open on first visit only
  useEffect(() => {
    if (typeof window === "undefined") return;
    const seen = localStorage.getItem(KEY) || LEGACY_KEYS.some((k) => localStorage.getItem(k));
    if (!seen) openIntro();
  }, [openIntro]);

  // Treasure-map: when reopened, restore last step the user reached.
  useEffect(() => {
    if (!introOpen) return;
    setPicked(null);
    setDemoChoice(null);
    if (typeof window !== "undefined") {
      const raw = localStorage.getItem(PROGRESS_KEY);
      const restored = raw ? Math.max(0, Math.min(TOTAL_STEPS - 1, parseInt(raw, 10) || 0)) : 0;
      setStep(restored);
    } else {
      setStep(0);
    }
  }, [introOpen]);

  // Persist every step change as the user's place on the map.
  useEffect(() => {
    if (typeof window === "undefined" || !introOpen) return;
    localStorage.setItem(PROGRESS_KEY, String(step));
  }, [step, introOpen]);

  if (!introOpen) return null;

  const dismiss = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem(KEY, "1");
      // Keep PROGRESS_KEY so the map remembers where the reader paused.
    }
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

  // Gates: step 3 needs a stake demo pick · step 5 needs a valid handle (or signed-in user) · step 6 needs a story.
  const canAdvance =
    step === 3 ? !!demoChoice : step === 5 ? handleReady || !!user : step === 6 ? !!picked : true;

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
              ? handleReady || user
                ? "this is me"
                : "pick a handle"
              : step === 6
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
        aria-label="close map"
      >
        <X className="size-4" />
      </button>

      <div className="flex-1 flex items-center justify-center px-6 py-10 overflow-y-auto">
        <div className="w-full max-w-sm space-y-6">
          {/* treasure map — the journey, not just a progress bar */}
          {showChrome && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[9px] tracking-[0.3em] uppercase text-foreground/35">
                  your map
                </span>
                <span className="text-[9px] text-foreground/40 lowercase tabular-nums">
                  {step}/{STEP_LABELS.length}
                </span>
              </div>
              <div className="relative">
                {/* path */}
                <div className="absolute top-3 left-3 right-3 h-px bg-foreground/10" />
                <div
                  className="absolute top-3 left-3 h-px bg-accent transition-all duration-500"
                  style={{
                    width: `calc(${Math.max(0, Math.min(STEP_LABELS.length - 1, step - 1))} * ((100% - 24px) / ${STEP_LABELS.length - 1}))`,
                  }}
                />
                {/* nodes */}
                <div className="relative flex items-start justify-between">
                  {STEP_LABELS.map((label, i) => {
                    const stepIdx = i + 1;
                    const reached = stepIdx < step;
                    const current = stepIdx === step;
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setStep(stepIdx)}
                        className="group flex flex-col items-center gap-1.5 w-10"
                        aria-label={`go to ${label}`}
                      >
                        <span
                          className={cn(
                            "size-6 rounded-full flex items-center justify-center text-[10px] tabular-nums transition-all ring-1",
                            current
                              ? "bg-accent text-background ring-accent scale-110 shadow-[0_0_0_4px_hsl(var(--accent)/0.15)]"
                              : reached
                                ? "bg-foreground text-background ring-foreground"
                                : "bg-background text-foreground/40 ring-foreground/15 group-hover:ring-foreground/40",
                          )}
                        >
                          {reached ? <Check className="size-3" /> : stepIdx}
                        </span>
                        <span
                          className={cn(
                            "text-[9px] tracking-wider uppercase transition-colors",
                            current
                              ? "text-accent"
                              : reached
                                ? "text-foreground/65"
                                : "text-foreground/30 group-hover:text-foreground/55",
                          )}
                        >
                          {label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* side-quests — optional detours off the main path */}
              <div className="mt-4 pt-3 border-t border-foreground/5">
                <div className="text-[9px] tracking-[0.3em] uppercase text-foreground/30 mb-2">
                  side-quests
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  <SideQuest
                    icon={<PenSquare className="size-3" />}
                    label="start a story"
                    onClick={() => {
                      dismiss();
                      navigate({ to: "/create" });
                    }}
                  />
                  <SideQuest
                    icon={<UserPlus className="size-3" />}
                    label="back an author"
                    onClick={() => {
                      dismiss();
                      navigate({ to: "/u/$handle", params: { handle: "mira" } });
                    }}
                  />
                  <SideQuest
                    icon={<Coins className="size-3" />}
                    label="place a stake"
                    onClick={() => {
                      const live = stories.find(
                        (s) => (s.proposals?.length ?? 0) > 0 && s.status !== "ended",
                      );
                      dismiss();
                      navigate({
                        to: "/s/$storyId",
                        params: { storyId: live?.id ?? stories[0].id },
                      });
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {step === 0 && <StepWelcome onStart={next} onSkip={dismiss} />}
          {step === 1 && <StepHook />}
          {step === 2 && <StepLoop />}
          {step === 3 && <StepStake demoChoice={demoChoice} onPick={setDemoChoice} />}
          {step === 4 && <StepWallet />}
          {step === 5 && <StepHandle onReadyChange={setHandleReady} />}
          {step === 6 && <StepPick picked={picked} onPick={setPicked} />}
          {step === 7 && (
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

function SideQuest({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ring-1 ring-foreground/10 text-foreground/55 hover:text-foreground hover:ring-foreground/30 text-[10px] lowercase transition-colors"
    >
      {icon}
      {label}
    </button>
  );
}
