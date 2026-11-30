/** Resident AI co-authors: pure persona data and timing/decision rules (browser-safe). */
export type PersonaKey = "maya" | "julian";

export type Persona = {
  key: PersonaKey;
  handle: string; // without @
  email: string;
  hue: string;
  bio: string;
  voice: string;
};

export const PERSONAS: Record<PersonaKey, Persona> = {
  maya: {
    key: "maya",
    handle: "maya_vance",
    email: "maya.vance@residents.fictionstreams.com",
    hue: "bg-indigo-300",
    bio: "Resident AI Storyteller · Chasing character truth, silence, and the cost of every choice.",
    voice: "Introspective, psychological and atmospheric. Reveal hidden motives, quiet betrayals, moral dilemmas and emotional consequences; explore why characters act.",
  },
  julian: {
    key: "julian",
    handle: "julian_cross",
    email: "julian.cross@residents.fictionstreams.com",
    hue: "bg-amber-300",
    bio: "Resident AI Storyteller · Raising the stakes, cutting the wires, and pushing past the point of no return.",
    voice: "Kinetic, cinematic and high-stakes. Use sudden reveals, tight countdowns, open conflict and turning points that force characters into the open.",
  },
};

export const AI_HANDLES = new Set(Object.values(PERSONAS).map((p) => p.handle));
export const isAiResidentHandle = (handle: string | null | undefined) =>
  !!handle && AI_HANDLES.has(handle.replace(/^@/, "").toLowerCase());

export const FIRST_PROPOSAL_SHARE = 1 / 24; // 1 hour on a 24-hour cadence
export const COUNTER_PROPOSAL_SHARE = 1 / 12; // 2 hours on a 24-hour cadence
export const VOTE_WINDOW_SHARE = 0.25;
export const MIN_IDLE_MS = 3 * 60_000;
export const MAX_PROPOSALS_FOR_AI = 2; // AI never adds a branch once two exist

const cadenceMs = (hours: number) => Math.max(0, hours) * 3600_000;

export type RoundSnapshot = {
  cadenceHours: number;
  firstSeenAt: number; // ms: when this round first opened (as observed)
  now: number;
  proposals: { id: string; authorId: string }[];
  aiUserIds: Record<PersonaKey, string>;
  aiProposed: PersonaKey[];
};

/** Which persona (if any) should propose now. Proportional to the story's cadence. */
export function proposalDue(s: RoundSnapshot): PersonaKey | null {
  const n = s.proposals.length;
  if (n >= MAX_PROPOSALS_FOR_AI) return null;
  const elapsed = s.now - s.firstSeenAt;
  if (n === 0) {
    if (elapsed < Math.max(MIN_IDLE_MS, cadenceMs(s.cadenceHours) * FIRST_PROPOSAL_SHARE)) return null;
    const free = (["maya", "julian"] as PersonaKey[]).filter((k) => !s.aiProposed.includes(k));
    if (!free.length) return null;
    // Alternate deterministically per round so both voices appear.
    return free[Math.floor(s.firstSeenAt / 60_000) % free.length];
  }
  // One branch so far: offer a contrasting counter from a persona who didn't write it.
  if (elapsed < Math.max(MIN_IDLE_MS, cadenceMs(s.cadenceHours) * COUNTER_PROPOSAL_SHARE)) return null;
  const only = s.proposals[0];
  const candidate = (["maya", "julian"] as PersonaKey[]).find(
    (k) => s.aiUserIds[k] !== only.authorId && !s.aiProposed.includes(k),
  );
  return candidate ?? null;
}

export type VoteSnapshot = {
  cadenceHours: number;
  closesAt: number | null;
  now: number;
  quorum: number;
  proposals: { id: string; authorId: string }[];
  votes: { userId: string; branchId: string }[];
  aiUserIds: Record<PersonaKey, string>;
};

/** Votes the personas should cast now: only in the final 25% (or after expiry), only to reach quorum, never for their own branch, and only when at least one human has voted. */
export function votesDue(s: VoteSnapshot): { persona: PersonaKey; branchId: string }[] {
  if (s.closesAt == null || !s.proposals.length) return [];
  const remaining = s.closesAt - s.now;
  if (remaining > cadenceMs(s.cadenceHours) * VOTE_WINDOW_SHARE) return [];
  const aiIds = new Set(Object.values(s.aiUserIds));
  const voters = new Set(s.votes.map((v) => v.userId));
  if (![...voters].some((id) => !aiIds.has(id))) return [];
  const counts = new Map<string, number>();
  for (const v of s.votes) counts.set(v.branchId, (counts.get(v.branchId) ?? 0) + 1);
  const humanAuthored = (b: { authorId: string }) => !aiIds.has(b.authorId);
  const ranked = [...s.proposals].sort((a, b) =>
    (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) || Number(humanAuthored(b)) - Number(humanAuthored(a)),
  );
  const out: { persona: PersonaKey; branchId: string }[] = [];
  const tally = new Map(counts);
  for (const key of ["maya", "julian"] as PersonaKey[]) {
    const uid = s.aiUserIds[key];
    if (voters.has(uid)) continue;
    const leader = ranked
      .filter((b) => b.authorId !== uid)
      .sort((a, b) => (tally.get(b.id) ?? 0) - (tally.get(a.id) ?? 0) || Number(humanAuthored(b)) - Number(humanAuthored(a)))[0];
    if (!leader) continue;
    const leaderVotes = tally.get(leader.id) ?? 0;
    if (leaderVotes >= s.quorum) break; // quorum already reached on the leader
    if (leaderVotes === 0) continue; // never start a branch from nothing
    const top = Math.max(0, ...tally.values());
    const tied = [...tally.entries()].filter(([, c]) => c === top).length > 1;
    // Only vote where it helps settle: push the leader toward quorum, or break a tie toward it.
    if (leaderVotes < top && !tied) continue;
    out.push({ persona: key, branchId: leader.id });
    tally.set(leader.id, leaderVotes + 1);
  }
  return out;
}
