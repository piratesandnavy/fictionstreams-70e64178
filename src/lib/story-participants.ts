export type StoryParticipant = { handle: string; hue: string };

type ParticipantProfile = { id: string; handle: string | null; hue: string };
type ParticipantBranch = { author_id: string; is_canon: boolean; is_proposal: boolean };

export function assembleParticipants(
  ownerId: string,
  branches: ParticipantBranch[],
  voterIds: string[],
  profiles: ParticipantProfile[],
): StoryParticipant[] {
  const ids = new Set([
    ownerId,
    ...branches.filter((b) => b.is_canon || b.is_proposal).map((b) => b.author_id),
    ...voterIds,
  ]);
  const byId = new Map(profiles.map((p) => [p.id, p]));
  return Array.from(ids).flatMap((id) => {
    const profile = byId.get(id);
    if (!profile?.handle?.trim()) return [];
    return [{ handle: profile.handle, hue: profile.hue }];
  });
}