import { useEffect, useRef, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { streamImage } from "@/lib/streamImage";
import { toast } from "sonner";
import type { DraftFields } from "./StepDraft";

export function StepCoverReveal({
  draft,
  coverDataUrl,
  onCover,
  onReadyChange,
}: {
  draft: DraftFields;
  coverDataUrl: string | null;
  onCover: (dataUrl: string | null) => void;
  onReadyChange?: (ready: boolean) => void;
}) {
  const [preview, setPreview] = useState<{ dataUrl: string; isFinal: boolean } | null>(
    coverDataUrl ? { dataUrl: coverDataUrl, isFinal: true } : null,
  );
  const [generating, setGenerating] = useState(false);
  const [regensLeft, setRegensLeft] = useState(1);
  const [failed, setFailed] = useState(false);
  const startedRef = useRef(false);

  // Always allow forward — failure is non-blocking.
  useEffect(() => {
    onReadyChange?.(true);
  }, [onReadyChange]);

  const run = async () => {
    setGenerating(true);
    setFailed(false);
    setPreview(null);
    onCover(null);
    try {
      let finalUrl: string | null = null;
      await streamImage(
        "/api/generate-cover",
        { title: draft.title, tagline: draft.tagline, openingBeat: draft.beat },
        (frame) => {
          setPreview({ dataUrl: frame.dataUrl, isFinal: frame.isFinal });
          if (frame.isFinal) finalUrl = frame.dataUrl;
        },
      );
      if (finalUrl) onCover(finalUrl);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "generation failed";
      setFailed(true);
      if (msg.includes("402") || msg.toLowerCase().includes("credit")) {
        toast.error("ai credits exhausted. you can still publish without a cover.");
      } else {
        toast.error(msg.toLowerCase());
      }
    } finally {
      setGenerating(false);
    }
  };

  // Auto-run once on mount if we don't already have a cover.
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    if (!coverDataUrl) void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const regen = () => {
    if (regensLeft <= 0 || generating) return;
    setRegensLeft((n) => n - 1);
    void run();
  };

  const today = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).toUpperCase();

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-baseline justify-between border-b border-ink pb-2">
        <span className="text-[10px] tracking-[0.3em] uppercase text-ink/55">No. 04 — The Cover</span>
        <span className="text-[10px] tracking-[0.2em] uppercase text-ink/35 italic">drawn for you</span>
      </div>

      <h2 className="font-serif text-[34px] leading-[1.02] text-ink text-balance">
        {generating ? "Inking the cover…" : failed ? "Your cover, deferred." : "Here it is."}
      </h2>

      {/* Faux magazine frame */}
      <figure className="mx-auto w-full max-w-[320px]">
        <div className="relative bg-paper-tint border border-ink/20 shadow-[0_1px_0_rgba(26,26,23,0.08)]">
          {/* Top masthead strip */}
          <div className="flex items-baseline justify-between px-3 pt-2 pb-1 border-b border-ink/15">
            <span className="text-[8px] tracking-[0.25em] uppercase text-ink/60">{today}</span>
            <span className="text-[8px] tracking-[0.3em] uppercase text-[color:var(--color-vermillion)] font-semibold">
              fictionstreams
            </span>
            <span className="text-[8px] tracking-[0.25em] uppercase text-ink/60">no. 01</span>
          </div>

          {/* Image */}
          <div className="relative aspect-[3/4] bg-paper overflow-hidden">
            {preview ? (
              <img
                src={preview.dataUrl}
                alt="generated cover"
                className={cn(
                  "absolute inset-0 size-full object-cover transition-[filter] duration-700",
                  preview.isFinal ? "blur-0" : "blur-2xl scale-105",
                )}
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                {generating ? (
                  <Loader2 className="size-5 animate-spin text-ink/60" />
                ) : failed ? (
                  <svg viewBox="0 0 60 80" className="w-14 h-20 text-ink/30" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <rect x="5" y="5" width="50" height="70" />
                    <path d="M15 30 L 45 60 M 45 30 L 15 60" />
                  </svg>
                ) : null}
              </div>
            )}
          </div>

          {/* Bottom plate — title + tagline */}
          <div className="px-3 py-3 border-t border-ink/15 bg-paper">
            <div className="font-serif text-[18px] leading-tight text-ink text-balance line-clamp-2">
              {draft.title || "Untitled"}
            </div>
            {draft.tagline && (
              <div className="font-serif italic text-[12px] leading-snug text-ink/70 mt-1 line-clamp-2">
                {draft.tagline}
              </div>
            )}
          </div>
        </div>
      </figure>

      <div className="flex items-center justify-center gap-4 pt-1">
        {failed ? (
          <button
            type="button"
            onClick={run}
            disabled={generating}
            className="text-[10px] tracking-[0.25em] uppercase inline-flex items-center gap-1.5 border border-ink px-4 py-2 hover:bg-ink hover:text-paper transition-colors"
          >
            {generating ? <Loader2 className="size-3 animate-spin" /> : <RefreshCw className="size-3" />}
            try again
          </button>
        ) : (
          <button
            type="button"
            onClick={regen}
            disabled={regensLeft <= 0 || generating || !preview?.isFinal}
            className={cn(
              "text-[10px] tracking-[0.25em] uppercase inline-flex items-center gap-1.5 italic transition-colors",
              regensLeft > 0 && preview?.isFinal && !generating
                ? "text-ink/70 hover:text-ink"
                : "text-ink/25 cursor-not-allowed",
            )}
          >
            <RefreshCw className="size-3" />
            {regensLeft > 0 ? "redraw once" : "no redraws left"}
          </button>
        )}
      </div>

      <p className="text-center text-[11px] text-ink/45 italic">
        {failed
          ? "you can still publish — a cover can be added later."
          : preview?.isFinal
          ? "keep it, or redraw before you publish."
          : "the ink is still wet."}
      </p>
    </div>
  );
}
