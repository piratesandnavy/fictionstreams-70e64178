import { useState } from "react";
import type { Branch } from "@/lib/mock-story";
import { ChevronDown, MessageSquare, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { AuthorLink } from "./AuthorLink";
import { BranchAlternates } from "./BranchAlternates";
import { BranchReactions } from "./BranchReactions";
import { BranchNotes } from "./BranchNotes";
import { DropVisuals } from "./DropVisuals";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { renderInline } from "@/lib/inline-md";
import { BeatText } from "./BeatText";
import { ReaderDropVisual } from "./VisualFrame";
import type { Highlight } from "@/lib/reader.functions";
import type { ComponentProps } from "react";

const weightClass: Record<Branch["weight"], string> = {
  high: "text-3xl leading-tight opacity-100",
  mid: "text-xl leading-relaxed opacity-85",
  low: "text-base leading-relaxed opacity-70",
};

async function shareBranch(storyId: string, branch: Branch) {
  if (typeof window === "undefined") return;
  const url = `${window.location.origin}/s/${storyId}/read?beat=${encodeURIComponent(branch.id)}`;
  const snippet = branch.text.length > 80 ? branch.text.slice(0, 80).trim() + "…" : branch.text;
  const shareData = { title: "fictionstreams", text: `"${snippet}"`, url };
  try {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      await navigator.share(shareData);
      return;
    }
  } catch {
    // user cancelled or share failed; fall through to copy
  }
  try {
    await navigator.clipboard.writeText(url);
    toast.success("link copied");
  } catch {
    toast.error("couldn't share");
  }
}

export function CanonicalBranch({
  branch,
  storyId,
  dimmed,
  highlights = [],
  onRemoveHighlight,
  visuals = [],
}: {
  branch: Branch;
  storyId: string;
  dimmed?: boolean;
  highlights?: Highlight[];
  onRemoveHighlight?: (id: string) => void;
  visuals?: ComponentProps<typeof ReaderDropVisual>["visuals"];
}) {
  const [open, setOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const hasAlts = (branch.alternates?.length ?? 0) > 0;

  return (
    <article className={cn("group transition-opacity duration-300", dimmed && "opacity-30")}>
      <div
        role="button"
        tabIndex={0}
        onClick={(e) => {
          // Selecting text to highlight must not toggle the drop.
          if (window.getSelection()?.toString()) return;
          if ((e.target as HTMLElement).closest("[data-beat-action]")) return;
          setRevealed((v) => !v);
        }}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setRevealed((v) => !v); } }}
        aria-expanded={revealed}
        className="block w-full text-left cursor-pointer"
      >
        <p
          data-bid={branch.id}
          className={cn(
            "font-serif text-pretty transition-all duration-500",
            weightClass[branch.weight],
          )}
        >
          {highlights.length > 0 ? (
            <BeatText text={branch.text} highlights={highlights} onHighlightClick={(id) => onRemoveHighlight?.(id)} />
          ) : (
            renderInline(branch.text)
          )}
        </p>
      </div>
      {!revealed && <ReaderDropVisual visuals={visuals} />}

      <div
        className={cn(
          "grid transition-all duration-500 ease-out",
          revealed
            ? "grid-rows-[1fr] opacity-100 translate-y-0"
            : "grid-rows-[0fr] opacity-0 -translate-y-1 pointer-events-none",
        )}
      >
        <div className="overflow-hidden">


      <div className="mt-3 flex items-center gap-3 flex-wrap">
        <span className="text-[10px] text-foreground/30 lowercase tabular-nums">
          {branch.stakes} staked
        </span>
        <span className="text-[10px] text-foreground/30 lowercase">
          by <AuthorLink handle={branch.author} className="text-foreground/40" />
        </span>
        {branch.beat && (
          <Link
            to="/s/$storyId"
            params={{ storyId }}
            search={{ beat: branch.beat.replace(/^#/, "") }}
            className="text-[10px] text-foreground/35 lowercase hover:text-accent transition-colors"
          >
            {branch.beat}
          </Link>
        )}
        {hasAlts && (
          <button
            onClick={() => setOpen((o) => !o)}
            className="ml-auto flex items-center gap-1 text-[10px] text-foreground/35 hover:text-foreground/70 lowercase"
          >
            {branch.alternates!.length} alt{branch.alternates!.length > 1 ? "s" : ""}
            <ChevronDown className={cn("size-3 transition-transform", open && "rotate-180")} />
          </button>
        )}
      </div>

      {open && hasAlts && <BranchAlternates items={branch.alternates!} />}

      <div className="mt-3 flex items-center gap-2">
        <BranchReactions initial={branch.reactions} />
        <button
          onClick={() => setNotesOpen((v) => !v)}
          className={cn(
            "flex items-center gap-1 px-2 py-1 rounded-full text-[10px] lowercase ring-1 transition-colors",
            notesOpen
              ? "ring-foreground/20 bg-foreground/[0.04] text-foreground"
              : "ring-foreground/5 text-foreground/45 hover:ring-foreground/20 hover:text-foreground/70",
          )}
        >
          <MessageSquare className="size-3" />
          <span>note</span>
          {branch.notes && branch.notes.length > 0 && (
            <span className="tabular-nums opacity-70">{branch.notes.length}</span>
          )}
        </button>
        <button
          onClick={() => shareBranch(storyId, branch)}
          className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] lowercase ring-1 ring-foreground/5 text-foreground/45 hover:ring-foreground/20 hover:text-foreground/70 transition-colors"
          aria-label="share this drop"
          title="share this drop"
        >
          <Share2 className="size-3" />
          <span>share</span>
        </button>
      </div>

      {notesOpen && <BranchNotes initial={branch.notes} branchId={branch.id} />}
      {revealed && <DropVisuals branchId={branch.id} />}
        </div>
      </div>
    </article>

  );
}
