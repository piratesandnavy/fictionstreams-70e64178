export function StepWelcome() {
  return (
    <div className="space-y-8 animate-in fade-in duration-500 text-center">
      <div className="flex flex-col items-center gap-1">
        <span className="font-serif lowercase text-[13px] tracking-[0.32em] text-ink/55">
          fictionstreams
        </span>
        <span className="block h-px w-10 bg-ink/25" aria-hidden />
      </div>
      <div className="flex items-center justify-center">
        {/* Spot illustration: branching quill */}
        <svg
          viewBox="0 0 200 140"
          className="w-40 h-28 text-ink"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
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

      <div className="space-y-5">
        <h1 className="font-serif text-[44px] leading-[1.04] text-ink text-balance">
          Stories that grow with their readers.
        </h1>
        <p className="font-serif italic text-[17px] leading-snug text-ink/65 text-balance px-4 max-w-sm mx-auto">
          Live fiction, written one line at a time — together.
        </p>
      </div>
    </div>
  );
}
