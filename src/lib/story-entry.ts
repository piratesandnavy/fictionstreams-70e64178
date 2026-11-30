export type StoryEntrySearch = { beat?: string; view?: "jacket" };

export function parseStoryEntrySearch(search: Record<string, unknown>): StoryEntrySearch {
  return {
    ...(typeof search['beat'] === "string" ? { beat: search['beat'] } : {}),
    ...(search['view'] === "jacket" ? { view: "jacket" as const } : {}),
  };
}

export function readerEntryRedirect(storyId: string, search: StoryEntrySearch, hash: string) {
  if (search.view === "jacket") return null;
  return {
    to: "/s/$storyId/read" as const,
    params: { storyId },
    search: search.beat ? { beat: search.beat } : {},
    hash,
    replace: true,
  };
}