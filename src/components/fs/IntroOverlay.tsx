import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { useFsUi } from "./FsUiContext";
import { X, ChevronLeft } from "lucide-react";
import { StepWelcome } from "./intro/StepWelcome";
import { StepLoop } from "./intro/StepLoop";
import { StepInvite } from "./intro/StepInvite";

const KEY = "fs_intro_v7";
const LEGACY_KEYS = [
  "fs_intro_v6",
  "fs_intro_v5",
  "fs_intro_v4",
  "fs_intro_v3",
  "fs_intro_v2",
  "fs_seen_intro",
];

const TOTAL_STEPS = 3;

export function IntroOverlay() {
  const navigate = useNavigate();
  const { introOpen, closeIntro, openIntro, user, openSignIn } = useFsUi();
  const [step, setStep] = useState(0);
  const [awaitingAuth, setAwaitingAuth] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const seen =
      localStorage.getItem(KEY) ||
      LEGACY_KEYS.some((k) => localStorage.getItem(k));
    if (!seen) openIntro();
  }, [openIntro]);

  useEffect(() => {
    if (!introOpen) {
      setStep(0);
      setAwaitingAuth(false);
    }
  }, [introOpen]);

  useEffect(() => {
    if (awaitingAuth && user) {
      setAwaitingAuth(false);
      dismiss();
      navigate({ to: "/create" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, awaitingAuth]);

  if (!introOpen) return null;

  function dismiss() {
    if (typeof window !== "undefined") localStorage.setItem(KEY, "1");
    closeIntro();
  }

  const next = () => {
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
      return;
    }
    if (user) {
      dismiss();
      navigate({ to: "/create" });
    } else {
      setAwaitingAuth(true);
      openSignIn();
    }
  };

  const back = () => setStep((s) => Math.max(0, s - 1));

  const onInlineAuthRequested = () => {
    setAwaitingAuth(true);
  };

  const ctaLabel =
    step === 0
      ? "begin"
      : step === 1
        ? "continue"
        : "start your first story";

  // On the final step, when signed out, the inline auth form owns the action.
  const showBottomCta = !(step === 2 && !user);

  return (
    <div
      className="fixed inset-0 z-[60] animate-in fade-in duration-300 flex flex-col"
      style={{ background: "#f5f1e8", color: "#1a1a17" }}
    >
      <button
        onClick={dismiss}
        className="absolute top-5 right-5 size-9 rounded-full hover:bg-ink/5 flex items-center justify-center text-ink/40 hover:text-ink/80 transition-colors z-10"
        aria-label="close"
      >
        <X className="size-4" />
      </button>

      <div className="flex-1 flex items-center justify-center px-6 py-12 overflow-y-auto">
        <div className="w-full max-w-md">
          {step === 0 && <StepWelcome />}
          {step === 1 && <StepLoop />}
          {step === 2 && (
            <StepInvite
              signedIn={!!user}
              onAuthStarted={onInlineAuthRequested}
              onGuest={dismiss}
            />
          )}
        </div>
      </div>

      {/* Bottom chrome: centered CTA · dots · back */}
      <div className="px-8 pb-10 pt-4">
        <div className="max-w-md mx-auto flex flex-col items-center gap-4">
          {showBottomCta && (
            <button
              onClick={next}
              className="px-7 py-2.5 text-[11px] tracking-[0.25em] uppercase font-medium border border-ink bg-ink text-paper hover:bg-paper hover:text-ink transition-colors whitespace-nowrap"
            >
              {ctaLabel}
            </button>
          )}

          <div className="flex items-center gap-2" aria-hidden>
            {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
              <span
                key={i}
                className={cn(
                  "block rounded-full transition-all duration-300",
                  i === step ? "size-2 bg-ink" : "size-1.5 bg-ink/25",
                )}
              />
            ))}
          </div>

          {step > 0 ? (
            <button
              onClick={back}
              className="inline-flex items-center gap-1 text-[11px] text-ink/45 hover:text-ink/80 italic transition-colors"
            >
              <ChevronLeft className="size-3" /> back
            </button>
          ) : (
            <span className="h-[18px]" aria-hidden />
          )}
        </div>
      </div>
    </div>
  );
}
