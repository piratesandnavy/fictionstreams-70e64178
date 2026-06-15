import { Mic, MicOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDictation } from "@/hooks/use-dictation";

/**
 * Small mic button. Appends recognized speech to the field by calling
 * `onAppend(text)`. Hidden on browsers without Web Speech support.
 *
 * Idle: bare ghost icon (no ring, no border).
 * Listening: solid red background, white icon, soft pulse.
 */
export function DictateButton({
  onAppend,
  className,
  inactiveClassName,
  size = "sm",
  title = "dictate",
}: {
  onAppend: (text: string) => void;
  className?: string;
  inactiveClassName?: string;
  size?: "xs" | "sm";
  title?: string;
}) {
  const { supported, listening, toggle } = useDictation((t) => {
    const trimmed = t.trim();
    if (trimmed) onAppend(trimmed);
  });
  if (!supported) return null;
  const dim = size === "xs" ? "size-6" : "size-7";
  const ic = size === "xs" ? "size-3" : "size-3.5";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={listening}
      aria-label={listening ? "stop dictation" : "start dictation"}
      title={title}
      className={cn(
        "inline-flex items-center justify-center rounded-full transition-colors focus:outline-none",
        dim,
        listening
          ? "bg-red-600 text-white animate-pulse"
          : cn("bg-transparent", inactiveClassName ?? "text-foreground/55 hover:text-foreground"),
        className,
      )}
    >
      {listening ? <MicOff className={ic} /> : <Mic className={ic} />}
    </button>
  );
}
