import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { useFsUi } from "./FsUiContext";
import { X, ChevronLeft } from "lucide-react";
import { StepWelcome } from "./intro/StepWelcome";
import { StepLoop } from "./intro/StepLoop";
import { StepHandle } from "./intro/StepHandle";
import { StepDraft, type DraftFields } from "./intro/StepDraft";
import { StepCoverReveal } from "./intro/StepCoverReveal";
import { StepPublish, type PublishedStory } from "./intro/StepPublish";
import { StepStakingStory } from "./intro/StepStakingStory";
import { Payoff } from "./intro/Payoff";

const KEY = "fs_intro_v6";
const LEGACY_KEYS = ["fs_intro_v5", "fs_intro_v4", "fs_intro_v3", "fs_intro_v2", "fs_seen_intro"];

// 0 welcome · 1 loop · 2 handle · 3 draft · 4 cover · 5 publish · 6 staking · 7 payoff
const TOTAL_STEPS = 8;

export function IntroOverlay() {
  const navigate = useNavigate();
  const { introOpen, closeIntro, openIntro, user } = useFsUi();
  const [step, setStep] = useState(0);
  const [handleReady, setHandleReady] = useState(false);
  const [draft, setDraft] = useState<DraftFields>({ title: "", tagline: "", beat: "" });
  const [draftReady, setDraftReady] = useState(false);
  const [coverDataUrl, setCoverDataUrl] = useState<string | null>(null);
  const [coverReady, setCoverReady] = useState(true);
  const [published, setPublished] = useState<PublishedStory | null>(null);
  const [busy, setBusy] = useState(false);

  // Auto-open on first visit only.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const seen =
      localStorage.getItem(KEY) || LEGACY_KEYS.some((k) => localStorage.getItem(k));
    if (!seen) openIntro();
  }, [openIntro]);

  // Reset on each open.
  useEffect(() => {
    if (!introOpen) return;
    setStep(0);
    setHandleReady(false);
    setDraft({ title: "", tagline: "", beat: "" });
    setDraftReady(false);
    setCoverDataUrl(null);
    setCoverReady(true);
    setPublished(null);
    setBusy(false);
  }, [introOpen]);

  // After publish lands, auto-advance to the staking story.
  useEffect(() => {
    if (published && step === 5) setStep(6);
  }, [published, step]);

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

  // Per-step gating
  const canAdvance =
    step === 2 ? handleReady || !!user :
    step === 3 ? draftReady :
    step === 4 ? coverReady :
    step === 5 ? false : // forced — publish handler advances on success
    true;

  const nextLabel =
    step === 0 ? "begin" :
    step === 1 ? "i see how" :
    step === 2 ? handleReady || user ? "this is me" : "pick a handle" :
    step === 3 ? draftReady ? "summon the cover" : "fill title & tagline" :
    step === 4 ? "i'll keep it" :
    step === 5 ? "publishing" :
    step === 6 ? "open my story" :
    "open";

  // Hide chrome on welcome (0), publish (5, has its own CTA), payoff (7)
  const showChrome = step !== 0 && step !== 5 && step !== TOTAL_STEPS - 1;

  return (
    <div
      className="fixed inset-0 z-[60] animate-in fade-in duration-300 flex flex-col"
      style={{ background: "#f5f1e8", color: "#1a1a17" }}
    >
      {/* Hairline progress */}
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
        <div className={cn("w-full", step === 3 || step === 5 ? "max-w-lg" : "max-w-md")}>
          {step === 0 && <StepWelcome onStart={next} onSkip={dismiss} />}
          {step === 1 && <StepLoop />}
          {step === 2 && <StepHandle onReadyChange={setHandleReady} />}
          {step === 3 && (
            <StepDraft draft={draft} onChange={setDraft} onValidityChange={setDraftReady} />
          )}
          {step === 4 && (
            <StepCoverReveal
              draft={draft}
              coverDataUrl={coverDataUrl}
              onCover={setCoverDataUrl}
              onReadyChange={setCoverReady}
            />
          )}
          {step === 5 && (
            <StepPublish
              draft={draft}
              coverDataUrl={coverDataUrl}
              published={published}
              onPublished={setPublished}
              onBusyChange={setBusy}
            />
          )}
          {step === 6 && <StepStakingStory />}
          {step === 7 && (
            <Payoff
              pickedTitle={published?.title ?? null}
              onOpen={() => (published ? goToStory(published.id) : dismiss())}
              onBrowse={() => {
                dismiss();
                navigate({ to: "/" });
              }}
            />
          )}

          {showChrome && (
            <div className="flex items-center justify-between pt-10 border-t border-ink/15 mt-10">
              <button
                onClick={back}
                disabled={busy || step === 0}
                className="inline-flex items-center gap-1 text-[11px] text-ink/45 hover:text-ink/80 italic transition-colors disabled:opacity-30"
              >
                <ChevronLeft className="size-3" /> back
              </button>
              <button
                onClick={next}
                disabled={!canAdvance || busy}
                className={cn(
                  "px-6 py-2.5 text-[11px] tracking-[0.25em] uppercase font-medium border transition-colors",
                  canAdvance && !busy
                    ? "border-ink bg-ink text-paper hover:bg-paper hover:text-ink"
                    : "border-ink/20 text-ink/30 cursor-not-allowed",
                )}
              >
                {nextLabel}
              </button>
            </div>
          )}

          {step === 5 && (
            <div className="pt-6 mt-6 text-center">
              <button
                onClick={back}
                disabled={busy}
                className="text-[11px] text-ink/40 hover:text-ink/70 italic inline-flex items-center gap-1 disabled:opacity-30"
              >
                <ChevronLeft className="size-3" /> back
              </button>
              <span className="text-ink/20 mx-3">·</span>
              <button
                onClick={dismiss}
                disabled={busy}
                className="text-[11px] text-ink/40 hover:text-ink/70 italic disabled:opacity-30"
              >
                i&rsquo;ll publish later
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
