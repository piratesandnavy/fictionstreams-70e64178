export function StepLoop() {
  return (
    <div className="space-y-7 animate-in fade-in duration-300">
      <div className="text-[10px] tracking-[0.3em] uppercase text-ink/45">
        No. 01 &mdash; The Loop
      </div>
      <h2 className="font-serif text-[36px] leading-[1.08] text-ink text-balance">
        Each line of canon is voted in.
      </h2>
      <p className="font-serif italic text-[16px] leading-snug text-ink/65">
        Three phases. About thirty-six hours. Then it repeats — forever, until the story ends.
      </p>

      {/* Three-vignette spot illustration */}
      <div className="grid grid-cols-3 gap-3 pt-2">
        <Vignette label="propose" caption="24h">
          <path d="M16 50 Q 32 30 56 30" />
          <path d="M56 30 Q 50 26 48 22" />
          <path d="M56 30 Q 50 34 48 38" />
          <path d="M14 56 L 30 56 M 14 62 L 26 62" strokeWidth="0.6" />
        </Vignette>
        <Vignette label="stake" caption="12h">
          <circle cx="36" cy="36" r="14" />
          <path d="M30 36 L 36 26 L 42 36 L 36 46 Z" />
          <path d="M22 60 L 50 60" strokeWidth="0.6" />
        </Vignette>
        <Vignette label="canon" caption="instant">
          <path d="M20 46 L 30 30 L 36 38 L 44 22 L 52 46 Z" />
          <path d="M20 52 L 52 52" />
          <circle cx="44" cy="22" r="1.5" fill="currentColor" />
        </Vignette>
      </div>

      <p className="font-serif text-[14px] leading-relaxed text-ink/75 pt-1">
        Anyone writes a candidate next beat. Readers stake <span className="tracking-tight">★</span> on the one they believe should be canon. The highest-staked beat is canonized — and winners earn their share of the pool.
      </p>
    </div>
  );
}

function Vignette({
  label,
  caption,
  children,
}: {
  label: string;
  caption: string;
  children: React.ReactNode;
}) {
  return (
    <figure className="flex flex-col items-center text-center">
      <div className="w-full aspect-square border border-ink/15 p-3 bg-paper-tint">
        <svg viewBox="0 0 72 72" className="w-full h-full text-ink" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {children}
        </svg>
      </div>
      <figcaption className="mt-2 font-serif italic text-[12px] text-ink/75">
        {label}
      </figcaption>
      <span className="text-[9px] tracking-[0.2em] uppercase text-ink/35 tabular-nums">
        {caption}
      </span>
    </figure>
  );
}
