/** Shared creation presets; existing custom cadence values remain valid. */
export const STORY_CADENCES = [
  { id: "flash", label: "flash · 15m", hours: 0.25, express: true },
  { id: "sprint", label: "sprint · 30m", hours: 0.5, express: true },
  { id: "rapid", label: "rapid · 1h", hours: 1, express: true },
  { id: "serial", label: "serial · 2h", hours: 2, express: true },
  { id: "daily", label: "daily · 24h", hours: 24, express: false },
  { id: "weekly", label: "weekly · 7d", hours: 168, express: false },
] as const;

export const DEFAULT_CADENCE = STORY_CADENCES[4];