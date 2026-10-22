import { useEffect } from "react";
import { useLocalState } from "./use-local-state";

export type ReaderSize = "s" | "m" | "l";
export type ReaderMeasure = "narrow" | "wide";
export type ReaderTheme = "default" | "sepia" | "dark";
export type ReaderFamily = "serif" | "sans";

export type ReaderPrefs = {
  size: ReaderSize;
  measure: ReaderMeasure;
  theme: ReaderTheme;
  family: ReaderFamily;
  reduceMotion: boolean;
};

export const DEFAULT_READER_PREFS: ReaderPrefs = {
  size: "m",
  measure: "narrow",
  theme: "default",
  family: "serif",
  reduceMotion: false,
};

export const SIZE_PX: Record<ReaderSize, number> = { s: 17, m: 19, l: 22 };
export const MEASURE_PX: Record<ReaderMeasure, number> = { narrow: 640, wide: 760 };

export function useReaderPrefs() {
  const [prefs, setPrefsRaw] = useLocalState<ReaderPrefs>(
    "fs_reader_prefs",
    DEFAULT_READER_PREFS,
  );

  // Respect OS reduced-motion as a default if user hasn't opted in
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches && !prefs.reduceMotion) {
      setPrefsRaw((p) => ({ ...p, reduceMotion: true }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = <K extends keyof ReaderPrefs>(key: K, value: ReaderPrefs[K]) =>
    setPrefsRaw((p) => ({ ...p, [key]: value }));

  return { prefs, update, reset: () => setPrefsRaw(DEFAULT_READER_PREFS) };
}
