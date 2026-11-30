import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { recordStoryReadFn } from "@/lib/story-reads.functions";

/**
 * Counts the signed-in reader once per story after a canon drop element
 * (marked with data-bid) is at least half visible for a second. A visit alone
 * is not reading. Shared by reader mode and the regular story view.
 */
export function useRecordStoryRead(
  storyId: string,
  enabled: boolean,
  getElements: () => Array<Element | null>,
  /** Re-observe when this changes, e.g. the canon drop count. */
  watch = 0,
) {
  const recordRead = useServerFn(recordStoryReadFn);
  const queryClient = useQueryClient();
  const recorded = useRef(false);
  const getRef = useRef(getElements);
  getRef.current = getElements;

  useEffect(() => {
    if (!enabled || recorded.current) return;
    const visible = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let pending = false;
    let disposed = false;
    const schedule = () => {
      if (timer) clearTimeout(timer);
      if (document.visibilityState !== "visible" || visible.size === 0 || pending || recorded.current) return;
      timer = setTimeout(() => {
        const branchId = visible.values().next().value;
        if (!branchId || document.visibilityState !== "visible") return;
        pending = true;
        void recordRead({ data: { storyId, branchId } })
          .then(() => {
            recorded.current = true;
            void queryClient.invalidateQueries({ queryKey: ["stories"] });
            void queryClient.invalidateQueries({ queryKey: ["story", storyId] });
          })
          .catch(() => {
            // Reading stays uninterrupted; retry on the next visible drop.
          })
          .finally(() => { if (!disposed) pending = false; });
      }, 1000);
    };
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const id = (entry.target as HTMLElement).dataset.bid;
        if (!id) continue;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) visible.add(id);
        else visible.delete(id);
      }
      schedule();
    }, { threshold: [0, 0.5] });
    getRef.current().forEach((el) => { if (el) observer.observe(el); });
    document.addEventListener("visibilitychange", schedule);
    return () => {
      disposed = true;
      if (timer) clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [enabled, storyId, watch, recordRead, queryClient]);

  useEffect(() => { recorded.current = false; }, [storyId]);
}
