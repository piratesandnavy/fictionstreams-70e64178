import { useEffect, useRef, useState } from "react";
import { Highlighter, Link2, StickyNote, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type Selection = {
  branchId: string;
  text: string;
  startOffset: number;
  endOffset: number;
  rect: { top: number; left: number };
};

type Props = {
  selection: Selection | null;
  onHighlight: () => void;
  onCopyLink: () => void;
  onAddNote: (note: string) => void;
  onDismiss: () => void;
};

export function BeatSelectionBar({
  selection,
  onHighlight,
  onCopyLink,
  onAddNote,
  onDismiss,
}: Props) {
  const [noteMode, setNoteMode] = useState(false);
  const [note, setNote] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (noteMode) requestAnimationFrame(() => inputRef.current?.focus());
  }, [noteMode]);

  useEffect(() => {
    setNoteMode(false);
    setNote("");
  }, [selection?.branchId, selection?.startOffset, selection?.endOffset]);

  if (!selection) return null;

  return (
    <div
      className={cn(
        "fixed z-40 -translate-x-1/2 -translate-y-full",
        "rounded-full bg-foreground text-background shadow-lg shadow-foreground/25",
        "flex items-center gap-0.5 px-1 py-1",
        "animate-in fade-in slide-in-from-bottom-1 duration-150",
      )}
      style={{ top: selection.rect.top - 8, left: selection.rect.left }}
      onMouseDown={(e) => e.preventDefault()} // keep selection alive
    >
      {!noteMode ? (
        <>
          <BarBtn label="highlight" onClick={onHighlight}>
            <Highlighter className="size-3.5" />
          </BarBtn>
          <BarBtn label="copy link" onClick={onCopyLink}>
            <Link2 className="size-3.5" />
          </BarBtn>
          <BarBtn label="note" onClick={() => setNoteMode(true)}>
            <StickyNote className="size-3.5" />
          </BarBtn>
          <BarBtn label="dismiss" onClick={onDismiss}>
            <X className="size-3.5" />
          </BarBtn>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (note.trim()) onAddNote(note.trim());
          }}
          className="flex items-center gap-1 px-1"
        >
          <input
            ref={inputRef}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="add a note…"
            className="bg-transparent text-[12px] lowercase placeholder:text-background/50 outline-none w-44"
            maxLength={500}
          />
          <button
            type="submit"
            className="text-[11px] lowercase px-2 py-0.5 rounded-full bg-background/15 hover:bg-background/25"
          >
            save
          </button>
        </form>
      )}
    </div>
  );
}

function BarBtn({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="size-7 inline-flex items-center justify-center rounded-full hover:bg-background/15 transition-colors"
    >
      {children}
    </button>
  );
}
