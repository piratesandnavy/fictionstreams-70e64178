import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BEAT_TAGS, type Proposal } from "@/lib/mock-story";
import { useFsUi } from "./FsUiContext";
import { useWallet } from "@/lib/use-wallet";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const STAKES = [5, 10, 25, 50, 100, 200];

export function ComposerDialog({
  open,
  onOpenChange,
  parentText,
  lockedBeat,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  parentText: string;
  lockedBeat?: string;
  onSubmit: (p: Proposal, stake: number) => void;
}) {
  const { user, openSignIn } = useFsUi();
  const { balance } = useWallet();
  const [text, setText] = useState("");
  const [beat, setBeat] = useState(lockedBeat ?? BEAT_TAGS[0]);
  const [stake, setStake] = useState(10);


  useEffect(() => {
    if (open) {
      setText("");
      setBeat(lockedBeat ?? BEAT_TAGS[0]);
      setStake(10);
    }
  }, [open, lockedBeat]);

  const count = text.length;
  const max = 280;
  const counterClass =
    count >= max ? "text-destructive" : count >= 260 ? "text-accent" : count >= 240 ? "text-foreground/60" : "text-foreground/30";

  const submit = () => {
    if (!text.trim()) return;
    if (!user) { openSignIn(); onOpenChange(false); return; }
    if (stake > walletBalance) { toast.error("not enough stars."); return; }
    onSubmit(
      {
        id: `u-${Date.now()}`,
        text: text.trim(),
        author: user.handle,
        beat,
        votePct: Math.max(1, Math.round((stake / 200) * 8)),
      },
      stake,
    );
    toast(`staked ${stake} ★ on your branch.`);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-background border-foreground/10 sm:max-w-[440px] rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl lowercase font-normal text-foreground/80">
            propose a branch
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <div className="rounded-xl bg-foreground/[0.025] p-3 ring-1 ring-foreground/5">
            <div className="text-[10px] text-foreground/35 lowercase mb-1">replying to</div>
            <p className="font-serif text-sm italic text-foreground/70 leading-snug line-clamp-3">
              {parentText}
            </p>
          </div>

          <div className="relative">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, max))}
              placeholder={user ? "write the next beat..." : "sign in to write the next beat..."}
              rows={5}
              autoFocus
              className="w-full bg-foreground/[0.02] ring-1 ring-foreground/10 rounded-xl p-3 pb-7 text-[15px] font-serif resize-none focus:outline-none focus:ring-foreground/30 placeholder:text-foreground/25 leading-snug"
            />
            <span className={cn("absolute bottom-2 right-3 text-[10px] font-mono tabular-nums", counterClass)}>
              {count}/{max}
            </span>
          </div>

          <div>
            <div className="text-[10px] text-foreground/35 lowercase mb-1.5">beat</div>
            <div className="flex flex-wrap gap-1.5">
              {BEAT_TAGS.map((t) => {
                const active = beat === t;
                const disabled = !!lockedBeat && lockedBeat !== t;
                return (
                  <button
                    key={t}
                    onClick={() => !disabled && setBeat(t)}
                    disabled={disabled}
                    className={cn(
                      "px-2.5 py-1 rounded-full text-[11px] lowercase ring-1 transition-colors",
                      active
                        ? "bg-foreground text-background ring-foreground"
                        : "ring-foreground/10 text-foreground/55 hover:ring-foreground/30",
                      disabled && "opacity-30 cursor-not-allowed",
                    )}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
            {lockedBeat && (
              <p className="text-[10px] text-foreground/35 lowercase mt-1.5 italic">
                round locked to {lockedBeat}.
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] text-foreground/35 lowercase">stake</span>
              <span className="text-[10px] text-foreground/45 lowercase tabular-nums">
                balance: {walletBalance.toLocaleString()} ★
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {STAKES.map((s) => {
                const active = stake === s;
                const tooMuch = s > walletBalance;
                return (
                  <button
                    key={s}
                    onClick={() => !tooMuch && setStake(s)}
                    disabled={tooMuch}
                    className={cn(
                      "px-3 py-1 rounded-full text-[11px] tabular-nums ring-1 transition-colors",
                      active
                        ? "bg-accent/15 ring-accent/40 text-foreground"
                        : "ring-foreground/10 text-foreground/55 hover:ring-foreground/30",
                      tooMuch && "opacity-30 cursor-not-allowed",
                    )}
                  >
                    {s} ★
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-foreground/5">
            <span className="text-[11px] text-foreground/45 lowercase">
              cost: <span className="text-foreground/80 tabular-nums">{stake} ★</span>
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onOpenChange(false)}
                className="px-3 py-1.5 text-[12px] lowercase text-foreground/60 hover:text-foreground"
              >
                cancel
              </button>
              <button
                onClick={submit}
                disabled={!text.trim() || (!!user && stake > walletBalance)}
                className="bg-foreground text-background px-4 py-1.5 rounded-full text-[12px] font-medium lowercase hover:opacity-90 transition-opacity disabled:opacity-30"
              >
                {user ? "propose" : "sign in"}
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
