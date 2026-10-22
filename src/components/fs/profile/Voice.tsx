import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function Voice({
  beats,
}: {
  beats: { id: string; text: string; storyId: string }[];
}) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || beats.length <= 1) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % beats.length), 7000);
    return () => clearInterval(t);
  }, [paused, beats.length]);

  if (beats.length === 0) {
    return (
      <p className="font-serif text-base text-foreground/40 italic lowercase">
        hasn't shaped canon yet — still in the proposal storm.
      </p>
    );
  }

  const b = beats[idx];
  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Link
        to="/s/$storyId/read"
        params={{ storyId: b.storyId }}
        search={{ beat: b.id }}
        className="block group"
      >
        <p
          key={b.id}
          className="font-serif text-pretty text-foreground/85 text-xl sm:text-2xl leading-snug animate-in fade-in duration-700"
        >
          “{b.text}”
        </p>
        <p className="mt-3 text-[10px] text-foreground/35 lowercase tracking-wide">
          {b.storyId} · canon
        </p>
      </Link>
      {beats.length > 1 && (
        <div className="mt-3 flex gap-1" aria-hidden>
          {beats.map((_, i) => (
            <span
              key={i}
              className={cn(
                "h-px transition-all duration-500",
                i === idx ? "w-6 bg-foreground/60" : "w-3 bg-foreground/15",
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
