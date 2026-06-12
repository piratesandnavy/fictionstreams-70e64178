import { ArrowRight } from "lucide-react";

export function StepWelcome({ onStart, onSkip }: { onStart: () => void; onSkip: () => void }) {
  return (
    <div className="space-y-10 animate-in fade-in duration-300 text-center">
      <div className="flex items-center justify-center">
        {/* Spot illustration: branching quill */}
        <svg viewBox="0 0 200 140" className="w-44 h-32 text-ink" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M40 120 Q 70 80 100 70 Q 130 60 160 30" />
          <path d="M100 70 Q 115 90 135 100" />
          <path d="M100 70 Q 90 95 70 115" />
          <circle cx="40" cy="120" r="2.5" fill="currentColor" />
          <circle cx="160" cy="30" r="2.5" fill="currentColor" />
          <circle cx="135" cy="100" r="2.5" fill="currentColor" />
          <circle cx="70" cy="115" r="2.5" fill="currentColor" />
          <path d="M156 26 L 168 14 L 174 20 L 162 32 Z" />
          <path d="M158 24 L 170 16" strokeWidth="0.6" />
        </svg>
      </div>

      <div className="space-y-3">
        <div className="text-[10px] tracking-[0.4em] uppercase text-ink/40">
          fictionstreams
        </div>
        <h1 className="font-serif text-[42px] leading-[1.05] text-ink text-balance">
          Stories that grow with their readers.
        </h1>
        <p className="font-serif italic text-[17px] leading-snug text-ink/65 text-balance px-2">
          read live fiction. propose the next line. stake on the one that should become canon.
        </p>
      </div>

      <div className="space-y-3 pt-2">
        <button
          onClick={onStart}
          className="inline-flex items-center gap-2 px-7 py-3 rounded-none border border-ink text-ink text-[11px] tracking-[0.25em] uppercase font-medium hover:bg-ink hover:text-paper transition-colors"
        >
          begin
          <ArrowRight className="size-3.5" />
        </button>
        <div>
          <button
            onClick={onSkip}
            className="text-[11px] text-ink/40 hover:text-ink/70 italic"
          >
            skip the introduction
          </button>
        </div>
      </div>
    </div>
  );
}
