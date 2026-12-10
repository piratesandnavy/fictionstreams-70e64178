export type StoryEntrySearch = { beat?: string; view?: "jacket" };

export function parseStoryEntrySearch(search: Record<string, unknown>): StoryEntrySearch {
  return {
    ...(typeof search['beat'] === "string" ? { beat: search['beat'] } : {}),
    ...(search['view'] === "jacket" ? { view: "jacket" as const } : {}),
  };
}

/** Story View is the landing page; only drop deep links (beat) jump into Reader Mode. */
export function readerEntryRedirect(storyId: string, search: StoryEntrySearch, hash: string) {
  if (!search.beat) return null;
  return {
    to: "/s/$storyId/read" as const,
    params: { storyId },
    search: { beat: search.beat },
    hash,
    replace: true,
  };
}
