import { Shuffle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { useFsUi } from "../FsUiContext";

const HUES = [
  "bg-amber-200",
  "bg-rose-200",
  "bg-sky-200",
  "bg-emerald-200",
  "bg-violet-200",
  "bg-stone-200",
];

const SUGGEST = [
  "tideforms",
  "nineofcups",
  "halffull",
  "petalcode",
  "junewatch",
  "orrin",
  "longsignal",
];

function randHandle() {
  return SUGGEST[Math.floor(Math.random() * SUGGEST.length)];
}

export function StepHandle({ onReadyChange }: { onReadyChange?: (ready: boolean) => void } = {}) {
  const { user, signIn } = useFsUi();
  const [handle, setHandle] = useState(() => user?.handle?.replace(/^@/, "") ?? "");
  const [hue, setHue] = useState(() => user?.hue ?? HUES[2]);
  const [suggestion] = useState(() => randHandle());
  const [balance, setBalance] = useState(0);

  const clean = useMemo(() => handle.trim().replace(/^@/, "").toLowerCase(), [handle]);
  const valid = clean.length >= 2 && /^[a-z0-9_]+$/.test(clean);

  useEffect(() => {
    onReadyChange?.(valid);
  }, [valid, onReadyChange]);

  // Tick the ★ balance once on mount — wallet & handle live on the same page now.
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const target = 1240;
    const dur = 900;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setBalance(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const persist = (h: string, c: string) => {
    if (h.length >= 2 && /^[a-z0-9_]+$/.test(h)) signIn(`@${h}`, c);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="text-[10px] tracking-[0.3em] uppercase text-ink/45">
        No. 03 &mdash; Your Wallet &amp; Handle
      </div>
      <h2 className="font-serif text-[36px] leading-[1.08] text-ink text-balance">
        A name to sign with. A purse to spend from.
      </h2>
      <p className="font-serif italic text-[16px] leading-snug text-ink/65">
        Lowercase, two or more letters. Your wallet is loaded — five <span>★</span> daily, more when a line you backed becomes canon.
      </p>

      {/* Receipt-style balance */}
      <div className="border-y-2 border-ink py-3 flex items-baseline justify-between">
        <span className="text-[10px] tracking-[0.3em] uppercase text-ink/55">
          opening balance
        </span>
        <span className="font-serif text-3xl text-ink tabular-nums">
          {balance.toLocaleString()} <span className="text-ink/60">★</span>
        </span>
      </div>

      {/* Handle input — editorial, underlined */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 border-b border-ink/30 focus-within:border-ink pb-1.5">
          <span className="font-serif text-ink/40 text-xl">@</span>
          <input
            value={handle}
            onChange={(e) => {
              const v = e.target.value;
              setHandle(v);
              persist(v.trim().replace(/^@/, "").toLowerCase(), hue);
            }}
            placeholder={suggestion}
            autoComplete="off"
            spellCheck={false}
            maxLength={20}
            className="flex-1 bg-transparent outline-none font-serif text-xl text-ink lowercase placeholder:text-ink/25"
          />
          <button
            type="button"
            onClick={() => {
              const s = randHandle();
              setHandle(s);
              persist(s, hue);
            }}
            className="text-[10px] text-ink/45 hover:text-ink/80 lowercase inline-flex items-center gap-1 italic"
          >
            <Shuffle className="size-3" />
            random
          </button>
        </div>
        <p className="text-[11px] text-ink/45 italic">
          {valid ? "looks good." : "two or more letters · a–z, 0–9, underscore."}
        </p>
      </div>

      {/* Color picker — small, marginal */}
      <div className="flex items-center gap-3">
        <span className="text-[10px] tracking-[0.25em] uppercase text-ink/45">color</span>
        <div className="flex items-center gap-2">
          {HUES.map((h) => (
            <button
              key={h}
              onClick={() => {
                setHue(h);
                persist(clean, h);
              }}
              aria-label={`hue ${h}`}
              className={cn(
                "size-5 rounded-full outline-1 -outline-offset-1 outline-ink/20 transition-transform",
                h,
                hue === h ? "ring-2 ring-ink scale-110" : "hover:scale-105",
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
