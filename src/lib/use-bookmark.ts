import { useEffect, useState } from "react";
import { useLocalState } from "./use-local-state";

export type Bookmark = { branchId: string; ts: number } | null;

export function useBookmark(storyId: string) {
  const [bookmark, setBookmarkRaw] = useLocalState<Bookmark>(
    `fs_bookmark_${storyId}`,
    null,
  );
  const [hydratedStory, setHydratedStory] = useState<string | null>(null);
  useEffect(() => { setHydratedStory(storyId); }, [storyId]);
  const setBookmark = (branchId: string) =>
    setBookmarkRaw({ branchId, ts: Date.now() });
  const clear = () => setBookmarkRaw(null);
  return { bookmark, setBookmark, clear, isReady: hydratedStory === storyId };
}
