import { Fragment, useMemo } from "react";
import type { Highlight } from "@/lib/reader.functions";

/** Drop text with saved highlights rendered as removable marks; shared by both story views. */
export function BeatText({
  text,
  highlights,
  onHighlightClick,
}: {
  text: string;
  highlights: Highlight[];
  onHighlightClick: (id: string) => void;
}) {
  // Merge non-overlapping, in-bounds highlights into segmented render.
  const segments = useMemo(() => {
    const valid = highlights
      .filter((h) => h.startOffset >= 0 && h.endOffset <= text.length && h.endOffset > h.startOffset)
      // Only keep highlights whose stored text still matches (tolerate beat-text edits).
      .filter((h) => text.slice(h.startOffset, h.endOffset) === h.selectedText)
      .sort((a, b) => a.startOffset - b.startOffset);
    const out: Array<{ type: "text" | "hl"; text: string; id?: string; note?: string | null }> = [];
    let cursor = 0;
    for (const h of valid) {
      if (h.startOffset < cursor) continue; // skip overlap
      if (h.startOffset > cursor) out.push({ type: "text", text: text.slice(cursor, h.startOffset) });
      out.push({ type: "hl", text: text.slice(h.startOffset, h.endOffset), id: h.id, note: h.note });
      cursor = h.endOffset;
    }
    if (cursor < text.length) out.push({ type: "text", text: text.slice(cursor) });
    return out;
  }, [text, highlights]);

  if (segments.length === 0) return <>{text}</>;

  return (
    <>
      {segments.map((s, i) =>
        s.type === "text" ? (
          <Fragment key={i}>{s.text}</Fragment>
        ) : (
          <mark
            key={i}
            data-beat-action="highlight"
            title={s.note ? `note: ${s.note} — click to remove` : "click to remove highlight"}
            onClick={(e) => {
              e.stopPropagation();
              if (s.id) onHighlightClick(s.id);
            }}
            className="bg-accent/30 text-inherit rounded-sm px-0.5 cursor-pointer hover:bg-accent/50 transition-colors"
          >
            {s.text}
          </mark>
        ),
      )}
    </>
  );
}
