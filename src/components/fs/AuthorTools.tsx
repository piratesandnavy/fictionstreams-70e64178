import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Wrench, Lock, Pin, Check, Image as ImageIcon, Archive, ArchiveRestore } from "lucide-react";
import { BEAT_TAGS } from "@/lib/mock-story";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { archiveStoryFn, updateStoryCoverFn } from "@/lib/stories.functions";
import { CoverPickerDialog } from "@/components/fs/CoverPickerDialog";
import type { ArtStyleId } from "@/lib/art-styles";

export function AuthorTools({
  visible,
  closed,
  onCloseRound,
  pinnedBeat,
  onPinBeat,
  onMarkCanon,
  storyId,
  storyTitle,
  storyTagline,
  currentCover,
  archived,
  inline,
  storyOnly,
}: {
  visible: boolean;
  closed: boolean;
  onCloseRound: () => void;
  pinnedBeat?: string;
  onPinBeat: (beat?: string) => void;
  onMarkCanon: () => void;
  storyId?: string;
  storyTitle?: string;
  storyTagline?: string;
  currentCover?: string | null;
  archived?: boolean;
  /** Render without fixed positioning, for a parent floating stack. */
  inline?: boolean;
  /** Hide round controls (reader mode has no local round state). */
  storyOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [coverOpen, setCoverOpen] = useState(false);
  const qc = useQueryClient();
  const updateCover = useServerFn(updateStoryCoverFn);
  const archive = useServerFn(archiveStoryFn);

  const invalidate = () => {
    if (!storyId) return;
    qc.invalidateQueries({ queryKey: ["story", storyId] });
    qc.invalidateQueries({ queryKey: ["stories"] });
    qc.invalidateQueries({ queryKey: ["author"] });
    qc.invalidateQueries({ queryKey: ["producer-studio"] });
  };

  const coverMutation = useMutation({
    mutationFn: (vars: { storyId: string; coverUrl: string | null; coverStyle?: ArtStyleId }) =>
      updateCover({ data: vars }),
    onSuccess: () => {
      toast.success("cover updated");
      invalidate();
    },
    onError: (e) =>
      toast.error(e instanceof Error ? e.message : "couldn't update cover"),
  });

  const archiveMutation = useMutation({
    mutationFn: (vars: { storyId: string; archived: boolean }) =>
      archive({ data: vars }),
    onSuccess: (res) => {
      toast.success(res.archived ? "story archived" : "story restored");
      invalidate();
    },
    onError: (e) =>
      toast.error(e instanceof Error ? e.message : "couldn't update story"),
  });

  if (!visible) return null;

  const hasStoryActions = !!storyId;

  return (
    <div className={inline ? "relative" : "fixed bottom-4 right-4 z-30 sm:right-[calc(50%-240px+12px)]"}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium lowercase",
              "bg-foreground text-background ring-1 ring-foreground shadow-lg shadow-foreground/20",
              "hover:opacity-90 transition-opacity",
            )}
          >
            <Wrench className="size-3.5" />
            author tools
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          sideOffset={6}
          className="w-[260px] p-2 bg-background border-foreground/10 rounded-xl"
        >
          {!storyOnly && (<>
          <div className="px-2 pt-1 pb-2 text-[10px] text-foreground/40 lowercase">
            round
          </div>

          <button
            onClick={() => { onCloseRound(); setOpen(false); toast("round closed by author."); }}
            disabled={closed}
            className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-left text-[12px] lowercase hover:bg-foreground/[0.04] disabled:opacity-40"
          >
            <Lock className="size-3.5 text-foreground/50" />
            close round early
          </button>

          <button
            onClick={() => { onMarkCanon(); setOpen(false); toast("marked as canon."); }}
            disabled={closed}
            className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-left text-[12px] lowercase hover:bg-foreground/[0.04] disabled:opacity-40"
          >
            <Check className="size-3.5 text-foreground/50" />
            mark current top as canon
          </button>

          <div className="mt-1 pt-2 border-t border-foreground/5 px-1">
            <div className="text-[10px] text-foreground/40 lowercase flex items-center gap-1.5 mb-1.5">
              <Pin className="size-3" /> pin a drop for next round
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                onClick={() => onPinBeat(undefined)}
                className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] lowercase ring-1",
                  !pinnedBeat ? "bg-foreground text-background ring-foreground" : "ring-foreground/10 text-foreground/55 hover:ring-foreground/30",
                )}
              >
                none
              </button>
              {BEAT_TAGS.map((t) => (
                <button
                  key={t}
                  onClick={() => onPinBeat(t)}
                  className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] lowercase ring-1",
                    pinnedBeat === t
                      ? "bg-accent/15 text-foreground ring-accent/40"
                      : "ring-foreground/10 text-foreground/55 hover:ring-foreground/30",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          </>)}

          {hasStoryActions && (
            <div className={storyOnly ? "" : "mt-2 pt-2 border-t border-foreground/5"}>
              <div className="px-2 pb-1.5 text-[10px] text-foreground/40 lowercase">
                story
              </div>
              <button
                onClick={() => { setCoverOpen(true); setOpen(false); }}
                className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-left text-[12px] lowercase hover:bg-foreground/[0.04]"
              >
                <ImageIcon className="size-3.5 text-foreground/50" />
                change cover
              </button>
              <button
                onClick={() => {
                  if (!storyId) return;
                  archiveMutation.mutate({ storyId, archived: !archived });
                  setOpen(false);
                }}
                disabled={archiveMutation.isPending}
                className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-left text-[12px] lowercase hover:bg-foreground/[0.04] disabled:opacity-40"
              >
                {archived ? (
                  <ArchiveRestore className="size-3.5 text-foreground/50" />
                ) : (
                  <Archive className="size-3.5 text-foreground/50" />
                )}
                {archived ? "unarchive story" : "archive story"}
              </button>
            </div>
          )}
        </PopoverContent>
      </Popover>

      {hasStoryActions && (
        <CoverPickerDialog
          open={coverOpen}
          onOpenChange={setCoverOpen}
          current={currentCover ?? null}
          title={storyTitle ?? ""}
          tagline={storyTagline ?? ""}
          onPick={(url, coverStyle) => {
            if (!storyId) return;
            coverMutation.mutate({ storyId, coverUrl: url, ...(coverStyle ? { coverStyle } : {}) });
            setCoverOpen(false);
          }}
        />
      )}
    </div>
  );
}
