import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  type ReaderFamily,
  type ReaderMeasure,
  type ReaderPrefs,
  type ReaderSize,
  type ReaderTheme,
  useReaderPrefs,
} from "@/lib/use-reader-prefs";
import { useEffect } from "react";
import { useFsUi } from "./FsUiContext";

type Props = {
  prefs: ReaderPrefs;
  update: ReturnType<typeof useReaderPrefs>["update"];
};

const SIZES: { v: ReaderSize; label: string }[] = [
  { v: "s", label: "S" },
  { v: "m", label: "M" },
  { v: "l", label: "L" },
];
const MEASURES: { v: ReaderMeasure; label: string }[] = [
  { v: "narrow", label: "narrow" },
  { v: "wide", label: "wide" },
];
const THEMES: { v: ReaderTheme; label: string }[] = [
  { v: "default", label: "default" },
  { v: "sepia", label: "sepia" },
  { v: "dark", label: "dark" },
];
const FAMILIES: { v: ReaderFamily; label: string }[] = [
  { v: "serif", label: "serif" },
  { v: "sans", label: "sans" },
];

export function ReaderSettings({ prefs, update }: Props) {
  const { readerSettingsOpen, setReaderSettingsOpen } = useFsUi();

  // close on escape handled by Popover
  useEffect(() => {
    if (!readerSettingsOpen) return;
  }, [readerSettingsOpen]);

  return (
    <Popover open={readerSettingsOpen} onOpenChange={setReaderSettingsOpen}>
      <PopoverTrigger asChild>
        <button
          className="p-1.5 rounded-full hover:bg-foreground/5 text-foreground/50 hover:text-foreground transition-colors"
          aria-label="reader settings"
        >
          <Settings2 className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[260px] rounded-2xl bg-popover border-foreground/10 p-4 space-y-4"
      >
        <Row label="type size">
          <Segmented
            options={SIZES}
            value={prefs.size}
            onChange={(v) => update("size", v)}
          />
        </Row>
        <Row label="measure">
          <Segmented
            options={MEASURES}
            value={prefs.measure}
            onChange={(v) => update("measure", v)}
          />
        </Row>
        <Row label="family">
          <Segmented
            options={FAMILIES}
            value={prefs.family}
            onChange={(v) => update("family", v)}
          />
        </Row>
        <Row label="theme">
          <Segmented
            options={THEMES}
            value={prefs.theme}
            onChange={(v) => update("theme", v)}
          />
        </Row>
        <label className="flex items-center justify-between gap-3 pt-1">
          <span className="text-[11px] text-foreground/55 lowercase">reduce motion</span>
          <button
            role="switch"
            aria-checked={prefs.reduceMotion}
            onClick={() => update("reduceMotion", !prefs.reduceMotion)}
            className={cn(
              "relative h-4 w-7 rounded-full transition-colors",
              prefs.reduceMotion ? "bg-foreground" : "bg-foreground/15",
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 size-3 rounded-full bg-background transition-transform",
                prefs.reduceMotion ? "translate-x-3.5" : "translate-x-0.5",
              )}
            />
          </button>
        </label>
        <p className="text-[10px] text-foreground/35 lowercase pt-1">
          press <kbd className="font-mono">r</kbd> to toggle ·{" "}
          <kbd className="font-mono">+/-</kbd> to resize
        </p>
      </PopoverContent>
    </Popover>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[11px] text-foreground/55 lowercase">{label}</span>
      {children}
    </div>
  );
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { v: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex rounded-full bg-foreground/[0.04] ring-1 ring-foreground/10 p-0.5">
      {options.map((o) => (
        <button
          key={o.v}
          onClick={() => onChange(o.v)}
          className={cn(
            "px-2.5 py-1 text-[11px] lowercase rounded-full transition-colors",
            value === o.v
              ? "bg-foreground text-background"
              : "text-foreground/55 hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
