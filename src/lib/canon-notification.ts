export function canonNotification(storyId: string, winner: { id: string; author_id: string; text: string }) {
  return {
    userId: winner.author_id,
    kind: "branch_canon" as const,
    title: "your drop became canon",
    body: winner.text.slice(0, 120),
    storyId,
    deeplink: `/s/${storyId}`,
    extra: { branchId: winner.id },
  };
}