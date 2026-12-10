/** Browser-safe story cast helpers. */
export type CastMember = { name: string; anchor: string };

export const CAST_MAX = 6;
export const CAST_NAME_MAX = 40;
export const CAST_ANCHOR_MAX = 60;

/** Trim, clamp, drop empties and case-insensitive duplicate names, cap the list. */
export function normalizeCast(value: unknown): CastMember[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: CastMember[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const name = typeof rec["name"] === "string" ? rec["name"].replace(/\s+/g, " ").trim().slice(0, CAST_NAME_MAX) : "";
    const anchor = typeof rec["anchor"] === "string" ? rec["anchor"].replace(/\s+/g, " ").trim().slice(0, CAST_ANCHOR_MAX) : "";
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    out.push({ name, anchor });
    if (out.length >= CAST_MAX) break;
  }
  return out;
}

/** Capitalize the first letter of every word, keeping the writer's other capitals. */
export function titleCaseWords(value: string): string {
  return value.replace(/(^|[\s\-—–/("“]|(?<!\p{L})['’‘])(\p{Ll})/gu, (_m, pre: string, ch: string) => pre + ch.toUpperCase());
}

/** One line describing the cast for AI prompts. */
export function castLine(cast: CastMember[]): string {
  return cast.map((c) => (c.anchor ? `${c.name} (${c.anchor})` : c.name)).join("; ");
}
