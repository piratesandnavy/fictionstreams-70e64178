export function StepLoop() {
  return (
    <div className="space-y-10 animate-in fade-in duration-500 text-center">
      <h2 className="font-serif text-[44px] leading-[1.04] text-ink text-balance">
        Propose. Stake. Canonize.
      </h2>
      <p className="font-serif italic text-[17px] leading-snug text-ink/65 text-balance max-w-sm mx-auto">
        Anyone writes the next beat. Readers stake on the one that should
        become canon. The highest-staked wins — and the story moves forward.
      </p>

      <div className="grid grid-cols-3 gap-4 max-w-sm mx-auto pt-2">
        <Vignette label="propose">
          <path d="M16 50 Q 32 30 56 30" />
          <path d="M56 30 Q 50 26 48 22" />
          <path d="M56 30 Q 50 34 48 38" />
          <path d="M14 56 L 30 56 M 14 62 L 26 62" strokeWidth="0.6" />
        </Vignette>
        <Vignette label="stake">
          <circle cx="36" cy="36" r="14" />
          <path d="M30 36 L 36 26 L 42 36 L 36 46 Z" />
          <path d="M22 60 L 50 60" strokeWidth="0.6" />
        </Vignette>
        <Vignette label="canon">
          <path d="M20 46 L 30 30 L 36 38 L 44 22 L 52 46 Z" />
          <path d="M20 52 L 52 52" />
          <circle cx="44" cy="22" r="1.5" fill="currentColor" />
        </Vignette>
      </div>
    </div>
  );
}

function Vignette({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <figure className="flex flex-col items-center text-center">
      <div className="w-full aspect-square p-3">
        <svg
          viewBox="0 0 72 72"
          className="w-full h-full text-ink"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          {children}
        </svg>
      </div>
      <figcaption className="font-serif italic text-[13px] text-ink/70">
        {label}
      </figcaption>
    </figure>
  );
}
