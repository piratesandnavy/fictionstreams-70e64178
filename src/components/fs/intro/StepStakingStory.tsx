export function StepStakingStory() {
  return (
    <div className="space-y-7 animate-in fade-in duration-300">
      <div className="flex items-baseline justify-between border-b border-ink pb-2">
        <span className="text-[10px] tracking-[0.3em] uppercase text-ink/55">No. 06 — Staking</span>
        <span className="text-[10px] tracking-[0.2em] uppercase text-ink/35 italic">the part that matters</span>
      </div>

      <h2 className="font-serif text-[36px] leading-[1.02] text-ink text-balance">
        Readers don&rsquo;t just read. They back lines.
      </h2>

      {/* Spot illustration — two hands placing chips on a folded page */}
      <div className="flex justify-center pt-1">
        <svg viewBox="0 0 220 120" className="w-56 h-32 text-ink" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {/* folded page */}
          <path d="M30 90 L 30 40 L 110 30 L 190 40 L 190 90 Z" />
          <path d="M110 30 L 110 90" strokeWidth="0.6" />
          <path d="M45 50 L 95 46 M 45 58 L 95 54 M 45 66 L 90 62" strokeWidth="0.5" />
          <path d="M125 50 L 175 54 M 125 58 L 175 62 M 125 66 L 170 70" strokeWidth="0.5" />
          {/* chip — vermillion accent */}
          <circle cx="80" cy="78" r="6" fill="var(--color-vermillion)" stroke="none" />
          <circle cx="80" cy="78" r="6" />
          {/* second chip stacked */}
          <circle cx="140" cy="80" r="6" />
          <circle cx="142" cy="76" r="6" />
          {/* hands as suggestion */}
          <path d="M14 96 Q 28 90 40 92" />
          <path d="M180 92 Q 196 90 206 96" />
        </svg>
      </div>

      <div className="space-y-4 font-serif text-[15.5px] leading-relaxed text-ink/80">
        <p>
          Every twelve hours, the candidates for the next beat go up for vote. Anyone can write one. Anyone can back one with <span className="text-ink">★</span>.
        </p>
        <p>
          Back the line that wins, your share of the pool grows and your name climbs the spine. Back a line that loses, the page turns without you.
        </p>
        <p className="italic text-ink/65">
          The stronger your taste, the louder your byline.
        </p>
      </div>

      <div className="border-t border-ink/15 pt-4 grid grid-cols-3 gap-3 text-center">
        <Stat n="5 ★" label="daily allowance" />
        <Stat n="12 h" label="staking window" />
        <Stat n="∞" label="seasons" />
      </div>
    </div>
  );
}

function Stat({ n, label }: { n: string; label: string }) {
  return (
    <div>
      <div className="font-serif text-[22px] text-ink leading-none tabular-nums">{n}</div>
      <div className="text-[9px] tracking-[0.25em] uppercase text-ink/45 mt-1">{label}</div>
    </div>
  );
}
