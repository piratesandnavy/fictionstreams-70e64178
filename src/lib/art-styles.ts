export const BASE_ART_STYLE_IDS = ["pixel", "claymation", "comic", "manga", "anime", "noir", "watercolor", "photoreal"] as const;
export const PRO_ART_STYLE_IDS = ["color-manga", "dark-fantasy", "cyberpunk", "graphic-novel", "oil-painting", "retro-sci-fi"] as const;
export const ART_STYLE_IDS = [...BASE_ART_STYLE_IDS, ...PRO_ART_STYLE_IDS] as const;
export type ArtStyleId = (typeof ART_STYLE_IDS)[number];

export const ART_STYLES: readonly { id: ArtStyleId; label: string; directive: string; pro?: true }[] = [
  { id: "pixel", label: "Pixel", directive: "chunky low-resolution 8-bit/16-bit retro arcade pixel art, very large square pixels with a clearly visible blocky pixel grid, hard stair-stepped edges, no anti-aliasing, no smooth gradients, a tiny limited palette of flat colors" },
  { id: "claymation", label: "Claymation", directive: "stop-motion claymation, characters and sets sculpted from plasticine with visible fingerprints and tool grooves, handmade forms, miniature studio sets, soft practical lighting, shallow miniature depth of field" },
  { id: "comic", label: "Comic", directive: "vintage western comic-book art, heavy black brush-ink contours, flat saturated four-color primaries, visible Ben-Day halftone print dots, dramatic dynamic poses" },
  { id: "manga", label: "Manga", directive: "pure black-and-white Japanese manga art, crisp G-pen inked linework, screentone dot shading, speedlines, stark white paper" },
  { id: "anime", label: "Anime", directive: "modern anime key-visual art, luminous cel-shading with hard shadow edges, glowing rim light, radiant saturated skies, expressive eyes, clean digital lineart" },
  { id: "noir", label: "Noir", directive: "film-noir illustration, extreme chiaroscuro, pitch-black shadows, venetian-blind light slashes, smoky near-monochrome greys with one amber accent" },
  { id: "watercolor", label: "Watercolor", directive: "traditional watercolor painting, wet-on-wet bleeds and blooms, translucent layered washes, pigment granulation, visible cold-press paper texture, soft lost edges" },
  { id: "photoreal", label: "Photoreal", directive: "photorealistic 35mm cinematic film still, real actors and locations, natural lighting, shallow depth of field bokeh, subtle film grain" },
  { id: "color-manga", label: "Color Manga", pro: true, directive: "premium full-color Japanese manga and modern webtoon art, crisp digital G-pen contours, luminous cel-shading, saturated color, screentone accents, dynamic panel-ready composition, clean cinematic highlights" },
  { id: "dark-fantasy", label: "Dark Fantasy", pro: true, directive: "prestige dark-fantasy oil illustration, gothic architecture, ominous volumetric light, torchlit chiaroscuro, heavily textured brushwork, intricate costume detail, moody atmospheric depth" },
  { id: "cyberpunk", label: "Cyberpunk", pro: true, directive: "cinematic cyberpunk neon-noir illustration, rain-slick streets, reflective wet asphalt, holographic flares, deep obsidian shadows, electric magenta and cyan accents, atmospheric science-fiction detail" },
  { id: "graphic-novel", label: "Graphic Novel", pro: true, directive: "prestige European bande dessinee graphic-novel illustration, architectural ink linework, matte gouache washes, refined muted atmospheric palette, elegant compositions, expressive hand-drawn characters" },
  { id: "oil-painting", label: "Oil Painting", pro: true, directive: "museum-quality traditional oil painting on linen, visible impasto bristle strokes, rich layered pigments, nuanced skin tones, dramatic natural light, classical composition, subtle canvas texture" },
  { id: "retro-sci-fi", label: "Retro Sci-Fi", pro: true, directive: "1970s retro science-fiction paperback cover art, optimistic analog future, vintage airbrushed acrylic painting, dramatic cosmic vistas, chunky spacecraft, warm faded inks, subtle aged paper grain" },
];

export const DEFAULT_ART_STYLE: ArtStyleId = "watercolor";
export const LEGACY_VISUAL_STYLES = ["graphic novel noir", "vintage manga", "dark fantasy", "watercolor", "retro anime"] as const;
export type VisualStyle = ArtStyleId | (typeof LEGACY_VISUAL_STYLES)[number];

const GENRES = new Set(["horror", "sci-fi", "fantasy", "noir", "thriller", "mystery", "adventure", "young-adult"]);
const PRO_STYLES = new Set<string>(PRO_ART_STYLE_IDS);

export function isArtStyle(value: unknown): value is ArtStyleId {
  return typeof value === "string" && (ART_STYLE_IDS as readonly string[]).includes(value);
}

export function isProArtStyle(value: unknown): value is (typeof PRO_ART_STYLE_IDS)[number] {
  return typeof value === "string" && PRO_STYLES.has(value);
}

export function canUseArtStyle(style: ArtStyleId, isPro: boolean): boolean {
  return !isProArtStyle(style) || isPro;
}

export function isVisualStyle(value: unknown): value is VisualStyle {
  return isArtStyle(value) || (typeof value === "string" && (LEGACY_VISUAL_STYLES as readonly string[]).includes(value));
}

export function resolveCoverStyle(tags: string[], explicit?: string | null, isPro = false): ArtStyleId {
  if (isArtStyle(explicit) && canUseArtStyle(explicit, isPro)) return explicit;
  return tags.some((tag) => GENRES.has(tag.toLowerCase())) ? "manga" : DEFAULT_ART_STYLE;
}

export function artStyleLabel(style: string): string {
  return ART_STYLES.find((item) => item.id === style)?.label ?? style;
}

export function artStyleDirective(style: string): string {
  const preset = ART_STYLES.find((item) => item.id === style)?.directive;
  if (preset) return preset;
  const legacy: Record<string, string> = {
    "graphic novel noir": "graphic novel noir illustration, heavy ink, dramatic shadows and halftone texture",
    "vintage manga": "vintage manga illustration, expressive ink lines and screentone shading",
    "dark fantasy": "dark fantasy illustration, atmospheric detail, dramatic light and painterly texture",
    watercolor: ART_STYLES.find((item) => item.id === "watercolor")!.directive,
    "retro anime": "retro anime cel art, vintage film color, expressive hand-drawn linework",
  };
  return legacy[style] ?? style;
}

/** The first active card locks the production. Before that, only Pro may override the author's cover style. */
export function resolveCharacterCardStyle(input: {
  coverStyle?: string | null;
  chosenStyle: ArtStyleId;
  existingStyles: { status: string; style: string }[];
  isPro: boolean;
}): VisualStyle {
  const established = input.existingStyles.find((card) => card.status !== "failed" && isVisualStyle(card.style));
  if (established && isVisualStyle(established.style)) return established.style;
  if (input.isPro) return input.chosenStyle;
  return isVisualStyle(input.coverStyle) ? input.coverStyle : DEFAULT_ART_STYLE;
}
