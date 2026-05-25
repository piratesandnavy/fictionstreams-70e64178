import { useState } from "react";
import { AuthorLink } from "./AuthorLink";
import { useFsUi } from "./FsUiContext";
import type { BranchNote } from "@/lib/mock-story";

export function BranchNotes({
  initial,
  branchId,
}: {
  initial?: BranchNote[];
  branchId: string;
}) {
  const [notes, setNotes] = useState<BranchNote[]>(initial ?? []);
  const [text, setText] = useState("");
  const { user, openSignIn } = useFsUi();

  const post = () => {
    if (!text.trim()) return;
    if (!user) { openSignIn(); return; }
    setNotes((prev) => [
      ...prev,
      { id: `${branchId}-${Date.now()}`, author: user.handle, text: text.trim(), when: "now" },
    ]);
    setText("");
  };

  return (
    <div className="mt-3 space-y-2 pl-3 border-l border-foreground/10 animate-in fade-in slide-in-from-top-1 duration-200">
      {notes.length === 0 ? (
        <p className="text-[11px] text-foreground/35 lowercase italic">no notes yet. be the first.</p>
      ) : (
        notes.map((n) => (
          <div key={n.id} className="space-y-0.5">
            <div className="text-[11px] text-foreground/40 lowercase flex items-center gap-1.5">
              <AuthorLink handle={n.author} className="text-foreground/55" />
              <span className="text-foreground/25">·</span>
              <span>{n.when}</span>
            </div>
            <p className="text-[13px] text-foreground/75 leading-snug">{n.text}</p>
          </div>
        ))
      )}
      <div className="flex items-center gap-2 pt-1">
        <input
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 140))}
          onKeyDown={(e) => e.key === "Enter" && post()}
          placeholder="leave a note..."
          className="flex-1 bg-transparent border-b border-foreground/10 focus:border-foreground/30 outline-none text-[12px] py-1 placeholder:text-foreground/25"
        />
        <button
          onClick={post}
          disabled={!text.trim()}
          className="text-[11px] lowercase text-foreground/60 hover:text-foreground disabled:opacity-30"
        >
          post
        </button>
      </div>
    </div>
  );
}
