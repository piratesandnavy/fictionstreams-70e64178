import { CANON_QUORUM } from "./quorum";

/** Rally invites: a writer or backer shares one open branch so friends can cast a free vote for it. */
export type RallyRole = "writer" | "backer";
export const RALLY_SNIPPET_MAX = 80;
export const RALLY_INTENT_KEY = "fs_rally_vote";
/** A vote tapped while signed out is kept this long, so signing in finishes it without a second tap. */
export const RALLY_INTENT_TTL_MS = 30 * 60 * 1000;

export type RallyIntent = { storyId: string; branchId: string; at: number };

export function rallySnippet(text: string): string {
  const clean = text.replace(/\*+/g, "").replace(/\s+/g, " ").trim();
  return clean.length > RALLY_SNIPPET_MAX ? `${clean.slice(0, RALLY_SNIPPET_MAX).trim()}…` : clean;
}

/** Handles arrive from a shared link, so only a plain handle is ever shown back. */
export function cleanRallyHandle(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const bare = value.replace(/^@/, "");
  return /^[A-Za-z0-9_.-]{1,32}$/.test(bare) ? bare : undefined;
}

export function rallyPath(storyId: string, branchId: string, from?: string | null): string {
  const handle = cleanRallyHandle(from);
  const query = `rally=${encodeURIComponent(branchId)}${handle ? `&from=${encodeURIComponent(handle)}` : ""}`;
  return `/s/${encodeURIComponent(storyId)}/read?${query}`;
}

/** Time left in words, or null when the round has no running clock (never promise a deadline that is not ticking). */
export function rallyTimeLeft(closesAt: string | null | undefined, now: number): string | null {
  if (!closesAt) return null;
  const ms = Date.parse(closesAt) - now;
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return "under a minute";
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  const m = minutes % 60;
  if (d > 0) return h > 0 ? `${d}d ${h}h` : `${d}d`;
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  return `${m}m`;
}

export function rallyVotesNeeded(voterCount: number): number {
  return Math.max(0, CANON_QUORUM - voterCount);
}

/** The ready-made invite: what it is, what to do, and that voting is free. The link is appended by the sharer. */
export function rallyMessage(input: {
  role: RallyRole;
  storyTitle: string;
  author: string;
  text: string;
  timeLeft: string | null;
  votesNeeded: number;
}): string {
  const quote = `“${rallySnippet(input.text)}”`;
  if (input.role === "writer") {
    const deadline = input.timeLeft ? ` before time runs out (${input.timeLeft} left)` : "";
    return `I just wrote the next twist in "${input.storyTitle}":\n\n${quote}\n\nVote free to make it canon${deadline}:`;
  }
  const author = input.author.startsWith("@") ? input.author : `@${input.author}`;
  const need = input.votesNeeded > 0 ? ` (${input.votesNeeded} more needed for canon)` : "";
  return `I'm backing this twist in "${input.storyTitle}" by ${author}:\n\n${quote}\n\nCast a free vote so it wins the round${need}:`;
}

export function rallyRole(viewerHandle: string | null | undefined, author: string): RallyRole {
  const bare = (h: string) => h.replace(/^@/, "").toLowerCase();
  return viewerHandle && bare(viewerHandle) === bare(author) ? "writer" : "backer";
}

export function rallyIntentMatches(intent: unknown, storyId: string, branchId: string, now: number): boolean {
  if (!intent || typeof intent !== "object") return false;
  const i = intent as Partial<RallyIntent>;
  return i.storyId === storyId && i.branchId === branchId && typeof i.at === "number" && now - i.at >= 0 && now - i.at <= RALLY_INTENT_TTL_MS;
}
