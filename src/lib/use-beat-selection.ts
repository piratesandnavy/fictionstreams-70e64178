import { useEffect } from "react";
import type { Branch } from "@/lib/mock-story";
import type { Selection } from "@/components/fs/BeatSelectionBar";

/** Surfaces a text selection inside one canon drop ([data-bid]) as a highlight/note target. */
export function useBeatSelection(
  active: boolean,
  canonical: Branch[],
  setSelection: (s: Selection | null) => void,
) {
  // Detect a selection that is fully inside one drop span and surface the toolbar.
  useEffect(() => {
    if (!active) return;
    const onSelect = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setSelection(null);
        return;
      }
      const range = sel.getRangeAt(0);
      const startEl =
        range.startContainer.nodeType === Node.ELEMENT_NODE
          ? (range.startContainer as Element)
          : range.startContainer.parentElement;
      const endEl =
        range.endContainer.nodeType === Node.ELEMENT_NODE
          ? (range.endContainer as Element)
          : range.endContainer.parentElement;
      const startBeat = startEl?.closest("[data-bid]") as HTMLElement | null;
      const endBeat = endEl?.closest("[data-bid]") as HTMLElement | null;
      if (!startBeat || startBeat !== endBeat) {
        setSelection(null);
        return;
      }
      const branchId = startBeat.dataset.bid;
      if (!branchId) return;
      const branch = canonical.find((b: Branch) => b.id === branchId);
      if (!branch) {
        setSelection(null);
        return;
      }
      const selected = sel.toString();
      if (!selected || selected.length < 2) {
        setSelection(null);
        return;
      }
      const start = branch.text.indexOf(selected);
      if (start < 0) {
        setSelection(null);
        return;
      }
      const rect = range.getBoundingClientRect();
      setSelection({
        branchId,
        text: selected,
        startOffset: start,
        endOffset: start + selected.length,
        rect: { top: rect.top, left: rect.left + rect.width / 2 },
      });
    };
    document.addEventListener("selectionchange", onSelect);
    return () => document.removeEventListener("selectionchange", onSelect);
  }, [active, canonical, setSelection]);
}
