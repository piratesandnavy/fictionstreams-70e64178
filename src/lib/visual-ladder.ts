// Browser-safe rules for on-demand drop visuals (panels & videos).
export type VisualKind = "panel" | "video";

export const VISUAL_COST: Record<VisualKind, number> = { panel: 50, video: 250 };
export const FREE_UNLOCKS_PER_WINDOW = 3;
export const COOLDOWN_WINDOW_MS = 4 * 60 * 60 * 1000;

export const STYLES = ["graphic novel noir", "vintage manga", "dark fantasy", "watercolor", "retro anime"] as const;
export const FRAMINGS = ["wide establishing", "close-up", "over the shoulder", "low angle", "bird's eye"] as const;
export const MOODS = ["moonlit", "neon", "golden hour", "candlelit", "stormy"] as const;

export type VisualStyle = (typeof STYLES)[number];
export type VisualFraming = (typeof FRAMINGS)[number];
export type VisualMood = (typeof MOODS)[number];

/** Cooldown state from the timestamps (ms) of the user's recent paid unlocks. Pro skips it. */
export function cooldownState(recentUnlocks: number[], now: number, isPro: boolean) {
  if (isPro) return { locked: false, readyAt: null as number | null, remaining: Infinity };
  const inWindow = recentUnlocks.filter((t) => now - t < COOLDOWN_WINDOW_MS).sort((a, b) => a - b);
  const remaining = Math.max(0, FREE_UNLOCKS_PER_WINDOW - inWindow.length);
  if (remaining > 0) return { locked: false, readyAt: null, remaining };
  const oldest = inWindow[inWindow.length - FREE_UNLOCKS_PER_WINDOW]!;
  return { locked: true, readyAt: oldest + COOLDOWN_WINDOW_MS, remaining: 0 };
}

/** Prompts are built only from curated presets plus the drop text — never free-form patron input. */
export function buildVisualPrompt(input: {
  kind: VisualKind;
  storyTitle: string;
  dropText: string;
  style: VisualStyle;
  framing: VisualFraming;
  mood: VisualMood;
  cast?: { name: string; anchor: string }[];
}) {
  const cast = (input.cast ?? []).filter((c) => c.anchor).map((c) => `${c.name}: ${c.anchor}`).join("; ");
  const medium = input.kind === "panel" ? "a single comic panel illustration, no text, no speech bubbles" : "a short cinematic vertical shot, no text overlays";
  return `Create ${medium} for the story "${input.storyTitle}". Scene: ${input.dropText}\nArt style: ${input.style}. Camera framing: ${input.framing}. Lighting mood: ${input.mood}.${cast ? ` Character anchors (keep consistent): ${cast}.` : ""} Keep it tasteful and suitable for a general audience.`;
}

/** Founding cut first, then alternate cuts by votes (newest wins ties). */
export function orderCuts<T extends { is_founding: boolean; votes: number; created_at: string }>(cuts: T[]): T[] {
  return [...cuts].sort((a, b) => {
    if (a.is_founding !== b.is_founding) return a.is_founding ? -1 : 1;
    if (a.votes !== b.votes) return b.votes - a.votes;
    return b.created_at.localeCompare(a.created_at);
  });
}
