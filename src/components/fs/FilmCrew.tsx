import { cn } from "@/lib/utils";

/** Film crew huddled over a glowing screen, backs to the viewer; one glances back now and then. */
export function FilmCrew({ caption = "the crew is on it…", className }: { caption?: string; className?: string }) {
  const crew = [
    { x: 40, h: 0, glance: "crew-glance-a" },
    { x: 100, h: 1, glance: "" },
    { x: 160, h: 2, glance: "crew-glance-b" },
    { x: 220, h: 3, glance: "" },
  ];
  const tones = ["#3a3330", "#4a3f38", "#2f2b2a", "#453a33"];
  return (
    <div role="status" aria-label="the crew is drawing your drop" className={cn("relative overflow-hidden rounded-xl bg-[#14110f] h-56", className)}>
      <style>{`
        @keyframes crew-flicker { 0%,100%{opacity:.85} 45%{opacity:1} 50%{opacity:.7} 55%{opacity:.95} }
        @keyframes crew-bob { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-1.5px)} }
        @keyframes crew-look { 0%,62%,100%{opacity:0} 66%,84%{opacity:1} }
        @keyframes crew-back { 0%,62%,100%{opacity:1} 66%,84%{opacity:0} }
        .crew-screen{animation:crew-flicker 2.4s infinite}
        .crew-body{animation:crew-bob 3s ease-in-out infinite}
        .crew-glance-a .face{animation:crew-look 7s infinite} .crew-glance-a .back{animation:crew-back 7s infinite}
        .crew-glance-b .face{animation:crew-look 7s 3.5s infinite;opacity:0} .crew-glance-b .back{animation:crew-back 7s 3.5s infinite}
        @media (prefers-reduced-motion: reduce){.crew-screen,.crew-body,.face,.back{animation:none!important}}
      `}</style>
      <svg viewBox="0 0 260 224" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id="crew-glow" cx="50%" cy="30%" r="70%"><stop offset="0" stopColor="#f5d58a" stopOpacity=".55" /><stop offset="1" stopColor="#f5d58a" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width="260" height="224" fill="url(#crew-glow)" className="crew-screen" />
        <rect x="45" y="18" width="170" height="96" rx="6" fill="#f7e7bd" className="crew-screen" />
        <path d="M60 100 L95 60 L120 85 L150 45 L200 100 Z" fill="#e6cf95" opacity=".7" />
        <line x1="230" y1="40" x2="230" y2="150" stroke="#2a2522" strokeWidth="3" />
        <rect x="222" y="30" width="22" height="14" rx="3" fill="#2a2522" />
        {crew.map((c, i) => (
          <g key={i} className={cn("crew-body", c.glance)} style={{ animationDelay: `${i * 0.4}s` }}>
            <path d={`M${c.x - 26} 224 Q${c.x - 24} ${158 - c.h * 2} ${c.x} ${156 - c.h * 2} Q${c.x + 24} ${158 - c.h * 2} ${c.x + 26} 224 Z`} fill={tones[i]} />
            <circle cx={c.x} cy={140 - c.h * 2} r="15" fill={tones[i]} className="back" />
            {c.glance && (
              <g className="face">
                <circle cx={c.x} cy={140 - c.h * 2} r="15" fill="#c9a27e" />
                <path d={`M${c.x - 15} ${138 - c.h * 2} Q${c.x} ${120 - c.h * 2} ${c.x + 15} ${138 - c.h * 2} Z`} fill={tones[i]} />
                <circle cx={c.x - 5} cy={143 - c.h * 2} r="1.6" fill="#1a1512" />
                <circle cx={c.x + 5} cy={143 - c.h * 2} r="1.6" fill="#1a1512" />
              </g>
            )}
            {i === 1 && <rect x={c.x + 8} y={128} width="16" height="10" rx="2" fill="#1f1b19" />}
          </g>
        ))}
      </svg>
      <p className="absolute bottom-2 left-0 right-0 text-center text-[10px] lowercase text-white/40">{caption}</p>
    </div>
  );
}

/** In-place stage on a drop while its video renders; resolves into the player when ready. */
export function ProductionStage() {
  return (
    <div className="relative">
      <FilmCrew className="h-auto aspect-video" caption="" />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
        <span className="flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium uppercase tracking-widest text-white backdrop-blur-sm">
          <span className="size-2 rounded-full bg-red-500 animate-pulse" /> rec
        </span>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 to-transparent p-4 pt-10">
        <p className="font-serif text-xl sm:text-2xl text-white">Action! Filming this drop…</p>
        <p className="mt-1 text-sm text-white/70">the crew is shooting your scene — it appears right here in a minute or two.</p>
      </div>
    </div>
  );
}
