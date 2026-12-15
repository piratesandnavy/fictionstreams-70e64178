// Browser-safe rules for on-demand drop visuals (panels & videos).
import { normalizeCast, type CastMember } from "./cast";
import { ART_STYLE_IDS, artStyleDirective, type VisualStyle } from "./art-styles";
export type { VisualStyle };
export type VisualKind = "panel" | "video";
export type ProductionKind = VisualKind | "storyboard";
export type StoryboardPanelCount = 2 | 3;

export const VISUAL_COST: Record<VisualKind, number> = { panel: 50, video: 250 };

export function productionCost(kind: ProductionKind, panelCount: StoryboardPanelCount = 2) {
  return kind === "storyboard" ? VISUAL_COST.panel * panelCount : VISUAL_COST[kind];
}

export function storyboardBeatLabels(panelCount: StoryboardPanelCount) {
  return panelCount === 3 ? ["Setup", "Turn", "Cliffhanger"] : ["Setup", "Consequence"];
}
export const FREE_UNLOCKS_PER_WINDOW = 3;
export const COOLDOWN_WINDOW_MS = 4 * 60 * 60 * 1000;

export const STYLES = ART_STYLE_IDS;
export const FRAMINGS = [
  "wide establishing",
  "close-up",
  "over the shoulder",
  "low angle",
  "bird's eye",
] as const;
export const MOODS = ["moonlit", "neon", "golden hour", "candlelit", "stormy"] as const;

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

export const SCENE_MAX = 300;

/** Trim, flatten and bound the patron's scene description. */
export function cleanScene(scene: string | undefined | null) {
  return (scene ?? "").replace(/\s+/g, " ").trim().slice(0, SCENE_MAX);
}

/** Resolve names against saved story anchors, never patron-supplied appearances. */
export function selectVisualCast(cast: unknown, names?: string[]): CastMember[] {
  const saved = normalizeCast(cast);
  if (names === undefined) return saved;
  const selected = new Set(names.map((name) => name.trim().toLowerCase()));
  return saved.filter((member) => selected.has(member.name.toLowerCase()));
}

export const MUSIC_MOODS = [
  "none",
  "cinematic strings",
  "dark synth",
  "lo-fi mystery",
  "tense pulse",
  "warm piano",
] as const;
export type MusicMood = (typeof MUSIC_MOODS)[number];

export type VisualPromptInput = {
  kind: VisualKind;
  storyTitle: string;
  dropText: string;
  style: VisualStyle;
  scene?: string;
  cast?: { name: string; anchor: string }[];
  music?: MusicMood;
  voice?: boolean;
};

/** Prompt = curated style + canon drop text + cast anchors + the patron's bounded scene description. */
export function buildVisualPrompt(input: VisualPromptInput) {
  const cast = (input.cast ?? [])
    .filter((c) => c.anchor)
    .map((c) => `${c.name}: ${c.anchor}`)
    .join("; ");
  const scene = cleanScene(input.scene);
  const medium =
    input.kind === "panel"
      ? "a single comic panel illustration, no text, no speech bubbles"
      : "a short cinematic vertical shot, no text overlays";
  return `Create ${medium} for the story "${input.storyTitle}". Scene: ${input.dropText}\nArt style: ${artStyleDirective(input.style)}.${scene ? ` Scene direction from the patron (stay true to the drop and the art style): ${scene}.` : ""}${cast ? ` Character anchors (keep consistent): ${cast}. Preserve each named character's face, hair, age and signature appearance across scenes. Scene direction must not override these anchors. Only depict selected characters when the scene calls for them; do not force a group portrait.` : ""} ${input.kind === "video" ? `${input.music && input.music !== "none" ? `Soundtrack: ${input.music} music. ` : "No music. "}${input.voice ? "Include a short spoken narration or dialogue voice drawn from the drop text. " : "No voiceover. "}` : ""}Keep it tasteful and suitable for a general audience.`;
}

/** Distinct, ordered shots of one canon moment; every prompt shares the same style and cast. */
export function buildStoryboardPrompts(
  input: Omit<VisualPromptInput, "kind"> & {
    panelCount: StoryboardPanelCount;
    panelDirections?: string[];
  },
) {
  return storyboardBeatLabels(input.panelCount).map((beat, index) => {
    const panelNumber = index + 1;
    const direction = cleanScene(input.panelDirections?.[index]);
    const base = buildVisualPrompt({ ...input, kind: "panel" });
    return `${base}\nStoryboard panel ${panelNumber} of ${input.panelCount}: ${beat}. Tell one continuous visual sequence across the panels; preserve the same setting, palette, character identities, wardrobe and art style. Depict only this panel's narrative beat, not a collage or multiple frames in one image.${direction ? ` The producer's direction for this specific panel: ${direction}.` : " Choose the clearest moment from the canon text for this narrative beat."} Keep this panel distinct from the other shots and end the sequence on the drop's existing moment without inventing later canon.`;
  });
}

/** Founding cut first, then alternate cuts by votes (newest wins ties). */
export function orderCuts<T extends { is_founding: boolean; votes: number; created_at: string }>(
  cuts: T[],
): T[] {
  return [...cuts].sort((a, b) => {
    if (a.is_founding !== b.is_founding) return a.is_founding ? -1 : 1;
    if (a.votes !== b.votes) return b.votes - a.votes;
    return b.created_at.localeCompare(a.created_at);
  });
}

/** Permanent unlock prices and funded producer / canon-author / platform shares. */
export const UNLOCK_PRICE: Record<VisualKind, number> = { panel: 2, video: 20 };

/** borrowedDeck: the cut used another producer's cast deck; on videos its owner takes 2★ of the producer's share. */
export function unlockSplit(kind: VisualKind, borrowedDeck = false) {
  const price = UNLOCK_PRICE[kind];
  const cast = kind === "video" && borrowedDeck ? 2 : 0;
  const producer = (kind === "video" ? 9 : 1) - cast;
  const author = kind === "video" ? 3 : 0;
  return { price, producer, author, cast, treasury: price - producer - author - cast };
}

/** Producers always see their own visuals; everyone else needs a paid unlock. */
export function canViewVisual(producerId: string, userId: string | null, unlocked: boolean) {
  return !!userId && (producerId === userId || unlocked);
}

/** Storage path inside the drop-visuals bucket from a stored media URL (or a bare path). */
export function mediaPath(url: string) {
  const i = url.indexOf("/drop-visuals/");
  return i >= 0 ? url.slice(i + "/drop-visuals/".length).split("?")[0]! : url;
}
