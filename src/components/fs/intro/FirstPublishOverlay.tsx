import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { X, ChevronLeft, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { grantFirstPublishBonusFn, FIRST_PUBLISH_REWARD } from "@/lib/wallet.functions";
import { stories as mockStories } from "@/lib/mock-stories";

const TOTAL_STEPS = 3;

export function FirstPublishOverlay({
  newStoryId,
  onDismiss,
}: {
  newStoryId: string;
  onDismiss: () => void;
}) {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [granted, setGranted] = useState<null | { amount: number; ok: boolean }>(null);
  const qc = useQueryClient();
  const grant = useServerFn(grantFirstPublishBonusFn);

  useEffect(() => {
    let alive = true;
    grant()
      .then((res) => {
        if (!alive) return;
        setGranted({ amount: res.granted ? res.amount : FIRST_PUBLISH_REWARD, ok: true });
        qc.invalidateQueries({ queryKey: ["wallet"] });
      })
      .catch(() => {
        if (!alive) return;
        setGranted({ amount: FIRST_PUBLISH_REWARD, ok: false });
      });
    return () => {
      alive = false;
    };
  }, [grant, qc]);

  const featured = useMemo(() => {
    const now = Date.now();
    const open = mockStories.filter(
      (s) => !s.archived && s.id !== newStoryId && s.closesAt && new Date(s.closesAt).getTime() > now,
    );
    const sorted = open.sort((a, b) => {
      const da = a.closesAt ? new Date(a.closesAt).getTime() - now : Infinity;
      const db = b.closesAt ? new Date(b.closesAt).getTime() - now : Infinity;
      return da - db;
    });
    if (sorted.length >= 2) return sorted.slice(0, 2);
    // fallback by stakes total
    return [...mockStories.filter((s) => s.id !== newStoryId)]
      .sort((a, b) => parseInt(b.stakes.replace(/\D/g, "") || "0") - parseInt(a.stakes.replace(/\D/g, "") || "0"))
      .slice(0, 2);
  }, [newStoryId]);

  const dismiss = (to?: { type: "story"; id: string } | { type: "discovery" } | { type: "self" }) => {
    if (typeof window !== "undefined") localStorage.setItem("fs_first_publish_v1", "1");
    onDismiss();
    if (!to || to.type === "discovery") {
      navigate({ to: "/" });
    } else if (to.type === "story") {
      navigate({ to: "/s/$storyId", params: { storyId: to.id } });
    } else {
      navigate({ to: "/s/$storyId", params: { storyId: newStoryId } });
    }
  };

  const next = () => {
    if (step < TOTAL_STEPS - 1) setStep((s) => s + 1);
    else dismiss({ type: "story", id: featured[0]?.id ?? newStoryId });
  };
  const back = () => setStep((s) => Math.max(0, s - 1));

  const ctaLabel =
    step === 0 ? "what are stars?" : step === 1 ? "show me where to spend them" : "jump to the vote";

  return (
    <div
      className="fixed inset-0 z-[70] animate-in fade-in duration-300 flex flex-col"
      style={{ background: "#f5f1e8", color: "#1a1a17" }}
    >
      <button
        onClick={() => dismiss({ type: "self" })}
        className="absolute top-5 right-5 text-[10px] tracking-[0.24em] uppercase text-ink/40 hover:text-ink/80 transition-colors z-10"
        aria-label="skip"
      >
        skip
      </button>
      <button
        onClick={() => dismiss({ type: "self" })}
        className="absolute top-4 left-5 size-9 rounded-full hover:bg-ink/5 flex items-center justify-center text-ink/40 hover:text-ink/80 transition-colors z-10"
        aria-label="close"
      >
        <X className="size-4" />
      </button>

      <div className="flex-1 flex items-center justify-center px-6 py-12 overflow-y-auto">
        <div className="w-full max-w-md">
          {step === 0 && <SlideCongrats granted={granted} />}
          {step === 1 && <SlideExplain />}
          {step === 2 && <SlideVote stories={featured} />}
        </div>
      </div>

      <div className="px-8 pb-10 pt-4">
        <div className="max-w-md mx-auto flex flex-col items-center gap-4">
          <button
            onClick={next}
            className="px-7 py-2.5 text-[11px] tracking-[0.25em] uppercase font-medium border border-ink bg-ink text-paper hover:bg-paper hover:text-ink transition-colors whitespace-nowrap"
          >
            {ctaLabel}
          </button>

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
            <button
              onClick={() => dismiss({ type: "self" })}
              className="text-[11px] text-ink/45 hover:text-ink/80 italic transition-colors"
            >
              read my new story instead
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function SlideCongrats({ granted }: { granted: null | { amount: number; ok: boolean } }) {
  return (
    <div className="space-y-9 text-center animate-in fade-in duration-500">
      <Stars />
      <div className="space-y-4">
        <h2 className="font-serif text-[40px] leading-[1.05] text-ink text-balance">
          Your first fiction is live.
        </h2>
        <p className="font-serif italic text-[16px] leading-snug text-ink/65 text-balance max-w-sm mx-auto">
          Readers are arriving. Here's something to spend on the work you love.
        </p>
      </div>
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 border border-ink/20 rounded-full bg-paper/40">
          <Sparkles className="size-3.5 text-ink/70" />
          <span className="font-serif lowercase text-[13px] text-ink/80 tabular-nums">
            {granted
              ? granted.ok
                ? `+${granted.amount} ★ added to your wallet`
                : `${FIRST_PUBLISH_REWARD} ★ on the way — check your wallet`
              : "granting your reward…"}
          </span>
        </div>
      </div>
    </div>
  );
}

function SlideExplain() {
  return (
    <div className="space-y-10 text-center animate-in fade-in duration-500">
      <h2 className="font-serif text-[36px] leading-[1.06] text-ink text-balance">
        Stars back the beats you believe in.
      </h2>
      <div className="grid grid-cols-3 gap-4 max-w-sm mx-auto">
        <Vignette label="stake">
          <circle cx="36" cy="36" r="14" />
          <path d="M30 36 L 36 26 L 42 36 L 36 46 Z" />
          <path d="M22 60 L 50 60" strokeWidth="0.6" />
        </Vignette>
        <Vignette label="propose">
          <path d="M16 50 Q 32 30 56 30" />
          <path d="M56 30 Q 50 26 48 22" />
          <path d="M56 30 Q 50 34 48 38" />
          <path d="M14 56 L 30 56 M 14 62 L 26 62" strokeWidth="0.6" />
        </Vignette>
        <Vignette label="create">
          <path d="M20 46 L 30 30 L 36 38 L 44 22 L 52 46 Z" />
          <path d="M20 52 L 52 52" />
          <circle cx="44" cy="22" r="1.5" fill="currentColor" />
        </Vignette>
      </div>
      <div className="space-y-3 max-w-sm mx-auto text-left font-serif italic text-[13px] leading-snug text-ink/70">
        <p><span className="text-ink/55 not-italic font-sans uppercase tracking-[0.18em] text-[10px] mr-2">stake</span>put stars on a proposed beat — the highest-staked becomes canon.</p>
        <p><span className="text-ink/55 not-italic font-sans uppercase tracking-[0.18em] text-[10px] mr-2">propose</span>write your own beat; if it wins, your stake returns with conviction.</p>
        <p><span className="text-ink/55 not-italic font-sans uppercase tracking-[0.18em] text-[10px] mr-2">create</span>open new stories — readers spend stars to shape them.</p>
      </div>
    </div>
  );
}

function SlideVote({ stories }: { stories: typeof mockStories }) {
  const navigate = useNavigate();
  return (
    <div className="space-y-8 text-center animate-in fade-in duration-500">
      <div className="space-y-3">
        <h2 className="font-serif text-[36px] leading-[1.06] text-ink text-balance">
          Two stories need a vote right now.
        </h2>
        <p className="font-serif italic text-[15px] text-ink/60 text-balance max-w-sm mx-auto">
          Spend your first stars where the story turns.
        </p>
      </div>
      <div className="space-y-3 max-w-sm mx-auto text-left">
        {stories.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              if (typeof window !== "undefined") localStorage.setItem("fs_first_publish_v1", "1");
              navigate({ to: "/s/$storyId", params: { storyId: s.id } });
            }}
            className="w-full p-4 border border-ink/15 hover:border-ink/45 transition-colors bg-paper/30 group"
          >
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-serif text-base lowercase text-ink line-clamp-1">{s.title}</span>
              {s.closesAt && (
                <span className="text-[10px] tracking-[0.18em] uppercase text-ink/50 tabular-nums shrink-0">
                  {timeLeft(s.closesAt)}
                </span>
              )}
            </div>
            <p className="font-serif italic text-[13px] text-ink/65 line-clamp-2 mt-1.5">{s.tagline}</p>
            <p className="text-[10px] lowercase text-ink/40 mt-2">{s.stakes} · {s.contributors} readers</p>
          </button>
        ))}
      </div>
    </div>
  );
}

function Vignette({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <figure className="flex flex-col items-center text-center">
      <div className="w-full aspect-square p-3">
        <svg viewBox="0 0 72 72" className="w-full h-full text-ink" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {children}
        </svg>
      </div>
      <figcaption className="font-serif italic text-[13px] text-ink/70">{label}</figcaption>
    </figure>
  );
}

function Stars() {
  return (
    <div className="flex items-center justify-center">
      <svg viewBox="0 0 200 90" className="w-44 h-20 text-ink" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <g className="animate-in fade-in zoom-in duration-700">
          <path d="M60 50 L 64 38 L 68 50 L 80 54 L 68 58 L 64 70 L 60 58 L 48 54 Z" />
        </g>
        <g className="animate-in fade-in zoom-in duration-1000 delay-150">
          <path d="M104 28 L 108 18 L 112 28 L 122 32 L 112 36 L 108 46 L 104 36 L 94 32 Z" />
        </g>
        <g className="animate-in fade-in zoom-in duration-1000 delay-300">
          <path d="M148 56 L 151 47 L 154 56 L 163 59 L 154 62 L 151 71 L 148 62 L 139 59 Z" />
        </g>
      </svg>
    </div>
  );
}

function timeLeft(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "closed";
  const h = Math.floor(ms / 3600_000);
  if (h < 1) return `${Math.max(1, Math.floor(ms / 60_000))}m left`;
  if (h < 24) return `${h}h left`;
  return `${Math.floor(h / 24)}d left`;
}
