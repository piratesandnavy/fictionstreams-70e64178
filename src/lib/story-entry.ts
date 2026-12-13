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

/** Explicit destinations always outrank saved reading progress. */
export function readerScrollTarget(hash: string, beat: string | undefined, bookmark: string | undefined, canonicalIds: readonly string[]) {
  if (hash === "pending") return { kind: "pending" } as const;
  if (beat && canonicalIds.includes(beat)) return { kind: "beat", id: beat } as const;
  if (bookmark && canonicalIds.includes(bookmark) && bookmark !== canonicalIds.at(-1)) {
    return { kind: "bookmark", id: bookmark } as const;
  }
  return { kind: "top" } as const;
}
