import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Wrench, Lock, Pin, Check } from "lucide-react";
import { BEAT_TAGS } from "@/lib/mock-story";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function AuthorTools({
  visible,
  closed,
  onCloseRound,
  pinnedBeat,
  onPinBeat,
  onMarkCanon,
}: {
  visible: boolean;
  closed: boolean;
  onCloseRound: () => void;
  pinnedBeat?: string;
  onPinBeat: (beat?: string) => void;
  onMarkCanon: () => void;
}) {
  const [open, setOpen] = useState(false);
  if (!visible) return null;

  return (
    <div className="fixed bottom-24 right-4 z-30 sm:right-[calc(50%-240px+12px)]">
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
          <div className="px-2 pt-1 pb-2 text-[10px] text-foreground/40 lowercase">
            author tools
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
              <Pin className="size-3" /> pin a beat for next round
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
        </PopoverContent>
      </Popover>
    </div>
  );
}
