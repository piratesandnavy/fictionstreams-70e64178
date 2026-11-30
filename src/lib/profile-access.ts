export function ownsProfile(viewerId: string | null, profileId: string): boolean {
  return viewerId !== null && viewerId === profileId;
}