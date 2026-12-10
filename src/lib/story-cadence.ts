/** Shared creation presets; existing custom cadence values remain valid. */
export const STORY_CADENCES = [
  { id: "flash", label: "Flash · 15m", name: "Flash", duration: "15", unit: "min", format: "Live drama", hours: 0.25 },
  { id: "rapid", label: "Rapid · 1h", name: "Rapid", duration: "1", unit: "hour", format: "Hourly serial", hours: 1 },
  { id: "daily", label: "Daily · 24h", name: "Daily", duration: "24", unit: "hours", format: "Daily serial", hours: 24 },
] as const;

export const DEFAULT_CADENCE = STORY_CADENCES[2];