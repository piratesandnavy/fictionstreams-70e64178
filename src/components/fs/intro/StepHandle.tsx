import { UserCircle2, Shuffle } from "lucide-react";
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
  "0xlyra",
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

  const clean = useMemo(() => handle.trim().replace(/^@/, "").toLowerCase(), [handle]);
  const valid = clean.length >= 2 && /^[a-z0-9_]+$/.test(clean);

  useEffect(() => {
    onReadyChange?.(valid);
  }, [valid, onReadyChange]);

  // Auto-persist on every valid change so the chrome "next" button gates correctly.
  // (Sign-in is cheap; no network in this prototype.)
  const persist = (h: string, c: string) => {
    if (h.length >= 2 && /^[a-z0-9_]+$/.test(h)) signIn(`@${h}`, c);
  };

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="inline-flex items-center gap-1.5 text-[10px] tracking-widest text-accent lowercase">
        <UserCircle2 className="size-3" /> step 05 · claim your handle
      </div>
      <h2 className="font-serif text-[28px] leading-[1.15] lowercase text-pretty">
        readers know you by your handle.
      </h2>
      <p className="text-[13px] text-foreground/55 lowercase leading-relaxed">
        no email yet. no password. pick something lowercase you'd be happy to see
        next to a beat that becomes canon.
      </p>

      {/* preview */}
      <div className="p-4 rounded-2xl ring-1 ring-foreground/10 bg-gradient-to-br from-accent/5 via-foreground/[0.02] to-transparent flex items-center gap-3">
        <div className={cn("size-12 rounded-full outline-1 -outline-offset-1 outline-black/5 shrink-0", hue)} />
        <div className="min-w-0 flex-1">
          <div className="font-serif text-xl lowercase truncate">
            @{clean || "you"}
          </div>
          <div className="text-[10px] text-foreground/40 lowercase">
            {valid ? "looks good" : "2+ letters · a–z, 0–9, _ only"}
          </div>
        </div>
      </div>

      {/* input */}
      <div>
        <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl ring-1 ring-foreground/10 focus-within:ring-foreground/40 transition-colors bg-foreground/[0.02]">
          <span className="text-foreground/40 text-sm">@</span>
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
            className="flex-1 bg-transparent outline-none text-sm lowercase placeholder:text-foreground/30"
          />
          <button
            type="button"
            onClick={() => {
              const s = randHandle();
              setHandle(s);
              persist(s, hue);
            }}
            className="text-[10px] text-foreground/40 hover:text-foreground/80 lowercase inline-flex items-center gap-1"
          >
            <Shuffle className="size-3" />
            random
          </button>
        </div>
      </div>

      {/* hue picker */}
      <div>
        <div className="text-[10px] tracking-widest text-foreground/35 uppercase mb-2">
          your color
        </div>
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
                "size-7 rounded-full outline-1 -outline-offset-1 outline-black/5 transition-transform",
                h,
                hue === h ? "ring-2 ring-foreground scale-110" : "hover:scale-105",
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
