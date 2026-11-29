export const DROP_LIMIT = 280;
/** First batch of three per draft session is free; each extra batch costs this many stars. */
export const EXTRA_CLIFFHANGERS_COST = 30;

export function appendCliffhanger(draft: string, ending: string): string | null {
  const combined = `${draft.trim()} ${ending.trim()}`.trim();
  return combined.length <= DROP_LIMIT ? combined : null;
}

export function validateCliffhangers(value: unknown, draft: string): string[] {
  if (!Array.isArray(value) || value.length !== 3) throw new Error("Expected three endings.");
  const endings: string[] = [];
  for (const ending of value) {
    if (typeof ending !== "string" || !ending.trim() || appendCliffhanger(draft, ending) === null) {
      throw new Error("Invalid cliffhanger ending.");
    }
    endings.push(ending.trim());
  }
  if (new Set(endings).size !== 3) throw new Error("Expected distinct endings.");
  return endings;
}