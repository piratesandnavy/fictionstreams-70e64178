import { useCallback, useEffect, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  getReaderStateFn,
  setBookmarkFn,
  clearBookmarkFn,
  addHighlightFn,
  removeHighlightFn,
  updateHighlightNoteFn,
  type Highlight,
  type ReaderState,
} from "./reader.functions";
import { useBookmark, type Bookmark } from "./use-bookmark";
import { useFsUi } from "@/components/fs/FsUiContext";

export function useReaderState(storyId: string) {
  const { user } = useFsUi();
  const qc = useQueryClient();
  const local = useBookmark(storyId);
  const migratedRef = useRef(false);

  const getState = useServerFn(getReaderStateFn);
  const pushBookmark = useServerFn(setBookmarkFn);
  const wipeBookmark = useServerFn(clearBookmarkFn);
  const pushHighlight = useServerFn(addHighlightFn);
  const dropHighlight = useServerFn(removeHighlightFn);
  const patchHighlightNote = useServerFn(updateHighlightNoteFn);

  const queryKey = useMemo(() => ["reader-state", user?.id ?? "guest", storyId], [user?.id, storyId]);

  const { data, isFetched } = useQuery({
    queryKey,
    queryFn: () => getState({ data: { storyId } }),
    enabled: !!user,
    staleTime: 30_000,
  });

  // First sign-in migration: if local has a bookmark and server doesn't.
  useEffect(() => {
    if (!user || !local.isReady || !isFetched || migratedRef.current) return;
    if (data?.bookmark) {
      migratedRef.current = true;
      return;
    }
    if (local.bookmark) {
      migratedRef.current = true;
      pushBookmark({ data: { storyId, branchId: local.bookmark.branchId } })
        .then(() => {
          local.clear();
          qc.invalidateQueries({ queryKey });
        })
        .catch(() => {
          migratedRef.current = false;
        });
    } else {
      migratedRef.current = true;
    }
  }, [user, isFetched, data?.bookmark, local, pushBookmark, qc, queryKey, storyId]);

  const bookmark: Bookmark = useMemo(() => {
    if (user && data?.bookmark) {
      return { branchId: data.bookmark.branchId, ts: new Date(data.bookmark.updatedAt).getTime() };
    }
    return local.bookmark;
  }, [user, data?.bookmark, local.bookmark]);

  const setBookmark = useCallback(
    (branchId: string) => {
      if (!user) {
        local.setBookmark(branchId);
        return;
      }
      // Optimistic update
      qc.setQueryData<ReaderState>(queryKey, (prev) => ({
        bookmark: { branchId, updatedAt: new Date().toISOString() },
        highlights: prev?.highlights ?? [],
      }));
      pushBookmark({ data: { storyId, branchId } }).catch((e) => {
        console.warn("setBookmark failed", e);
      });
    },
    [user, local, qc, queryKey, pushBookmark, storyId],
  );

  const clear = useCallback(() => {
    if (!user) {
      local.clear();
      return;
    }
    qc.setQueryData<ReaderState>(queryKey, (prev) => ({
      bookmark: null,
      highlights: prev?.highlights ?? [],
    }));
    wipeBookmark({ data: { storyId } }).catch((e) => console.warn("clearBookmark failed", e));
  }, [user, local, qc, queryKey, wipeBookmark, storyId]);

  const highlights: Highlight[] = useMemo(() => (user ? data?.highlights ?? [] : []), [user, data]);

  const addHighlight = useCallback(
    async (input: {
      branchId: string;
      selectedText: string;
      startOffset: number;
      endOffset: number;
      note?: string;
    }) => {
      if (!user) {
        toast.error("sign in to save highlights.");
        return;
      }
      try {
        const row = await pushHighlight({ data: { storyId, ...input } });
        qc.setQueryData<ReaderState>(queryKey, (prev) => ({
          bookmark: prev?.bookmark ?? null,
          highlights: [...(prev?.highlights ?? []), row],
        }));
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "couldn't save highlight");
      }
    },
    [user, pushHighlight, qc, queryKey, storyId],
  );

  const removeHighlight = useCallback(
    async (id: string) => {
      if (!user) return;
      qc.setQueryData<ReaderState>(queryKey, (prev) => ({
        bookmark: prev?.bookmark ?? null,
        highlights: (prev?.highlights ?? []).filter((h) => h.id !== id),
      }));
      try {
        await dropHighlight({ data: { id } });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "couldn't remove highlight");
        qc.invalidateQueries({ queryKey });
      }
    },
    [user, dropHighlight, qc, queryKey],
  );

  const updateHighlightNote = useCallback(
    async (id: string, note: string | null) => {
      if (!user) return;
      qc.setQueryData<ReaderState>(queryKey, (prev) => ({
        bookmark: prev?.bookmark ?? null,
        highlights: (prev?.highlights ?? []).map((h) => (h.id === id ? { ...h, note } : h)),
      }));
      try {
        await patchHighlightNote({ data: { id, note } });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "couldn't save note");
        qc.invalidateQueries({ queryKey });
      }
    },
    [user, patchHighlightNote, qc, queryKey],
  );

  return {
    isReady: local.isReady && (!user || isFetched),
    bookmark,
    setBookmark,
    clear,
    highlights,
    addHighlight,
    removeHighlight,
    updateHighlightNote,
  };
}
