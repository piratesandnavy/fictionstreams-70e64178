import { useRef } from "react";
import { Mic } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDictation } from "@/hooks/use-dictation";

/** Insert spoken text at [start,end) with clean spacing; returns next value + caret. */
export function insertDictation(value: string, start: number, end: number, text: string, max: number) {
  const before = value.slice(0, start);
  const after = value.slice(end);
  const lead = before && !/\s$/.test(before) ? " " : "";
  const trail = after && !/^[\s.,!?;:]/.test(after) ? " " : "";
  const room = Math.max(0, max - before.length - after.length - lead.length - trail.length);
  const piece = text.slice(0, room);
  if (!piece) return { next: value, caret: end };
  const ins = lead + piece + trail;
  return { next: before + ins + after, caret: before.length + lead.length + piece.length };
}

/**
 * Mic button that inserts recognized speech at the cursor of the sibling
 * text field (the first textarea/input in the same parent).
 * Idle: bare ghost mic. Listening: red mic with a pulsing ring.
 */
export function DictateButton({
  value,
  onChange,
  maxLength = 10000,
  className,
  inactiveClassName,
  size = "sm",
  title = "dictate",
}: {
  value: string;
  onChange: (next: string) => void;
  maxLength?: number;
  className?: string;
  inactiveClassName?: string;
  size?: "xs" | "sm";
  title?: string;
}) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const field = () =>
    btnRef.current?.parentElement?.querySelector<HTMLTextAreaElement | HTMLInputElement>("textarea, input") ?? null;

  const { supported, listening, toggle } = useDictation((t) => {
    const trimmed = t.trim();
    if (!trimmed) return;
    const el = field();
    const cur = valueRef.current;
    const start = el?.selectionStart ?? cur.length;
    const end = el?.selectionEnd ?? cur.length;
    const { next, caret } = insertDictation(cur, start, end, trimmed, maxLength);
    valueRef.current = next;
    onChange(next);
    requestAnimationFrame(() => {
      const f = field();
      if (f) {
        f.focus();
        f.setSelectionRange(caret, caret);
      }
    });
  });
  if (!supported) return null;
  const dim = size === "xs" ? "size-6" : "size-7";
  const ic = size === "xs" ? "size-3" : "size-3.5";
  return (
    <button
      ref={btnRef}
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={toggle}
      aria-pressed={listening}
      aria-label={listening ? "stop dictation" : "start dictation"}
      title={listening ? "listening — tap to stop" : title}
      className={cn(
        "relative inline-flex items-center justify-center rounded-full transition-colors focus:outline-none",
        dim,
        listening
          ? "text-red-600"
          : cn("bg-transparent", inactiveClassName ?? "text-foreground/55 hover:text-foreground"),
        className,
      )}
    >
      {listening && (
        <span aria-hidden className="absolute inset-0 rounded-full bg-red-500/25 animate-ping" />
      )}
      {listening && <span aria-hidden className="absolute inset-0 rounded-full bg-red-500/15" />}
      <Mic className={cn(ic, "relative")} />
    </button>
  );
}
