import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { makeSigil, sigilSeed } from "@/lib/sigil";

export function Sigil({
  handle,
  accepted,
  biggestWonStake,
  size = 160,
  hueClass,
}: {
  handle: string;
  accepted: number;
  biggestWonStake: number;
  size?: number;
  hueClass?: string;
}) {
  const seed = sigilSeed(handle, accepted, biggestWonStake);
  const spec = useMemo(() => makeSigil(seed), [seed]);
  const [flare, setFlare] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const key = `sigil:last:${handle}`;
    const last = window.localStorage.getItem(key);
    window.localStorage.setItem(key, seed);
    if (last && last !== seed) {
      setFlare(true);
      const t = setTimeout(() => setFlare(false), 1200);
      return () => clearTimeout(t);
    }
  }, [handle, seed]);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg
        viewBox="0 0 200 200"
        width={size}
        height={size}
        className={cn("text-foreground/70 transition-opacity", flare && "animate-pulse")}
        aria-hidden
      >
        <g transform="translate(100 100)" fill="none" stroke="currentColor">
          {spec.rings.map((r, i) => (
            <circle
              key={i}
              cx={0}
              cy={0}
              r={r.r}
              strokeWidth={r.w}
              strokeDasharray={r.dash ?? undefined}
              opacity={i === spec.accentRingIndex ? 0.95 : 0.4}
            />
          ))}
          {spec.spokes.map((s, i) => (
            <line
              key={i}
              x1={0}
              y1={0}
              x2={Math.cos(s.angle) * s.len}
              y2={Math.sin(s.angle) * s.len}
              strokeWidth={s.w}
              opacity={0.45}
            />
          ))}
          <polygon
            points={Array.from({ length: spec.glyphSides }, (_, i) => {
              const a = (i / spec.glyphSides) * Math.PI * 2 + spec.glyphRotate;
              return `${Math.cos(a) * spec.glyphR},${Math.sin(a) * spec.glyphR}`;
            }).join(" ")}
            strokeWidth={1.2}
            className="text-foreground"
          />
        </g>
      </svg>
      {hueClass && (
        <span
          className={cn(
            "absolute top-2 right-2 size-2 rounded-full ring-1 ring-foreground/10",
            hueClass,
          )}
          aria-hidden
        />
      )}
    </div>
  );
}
