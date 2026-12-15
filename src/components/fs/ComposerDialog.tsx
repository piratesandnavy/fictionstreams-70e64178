import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BEAT_TAGS, type Proposal } from "@/lib/mock-story";
import { useFsUi } from "./FsUiContext";
import { useLocalState } from "@/lib/use-local-state";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Eye, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SpellCheckButton } from "@/components/fs/SpellCheckButton";
import { OpeningCliffhangerDialog } from "@/components/fs/OpeningCliffhangerDialog";
import { useWallet } from "@/lib/use-wallet";
import { canAffordProposalStake, PROPOSAL_STAKES } from "@/lib/proposal-stake";
import { renderInline as renderMd } from "@/lib/inline-md";
import { DictateButton } from "@/components/fs/DictateButton";

const SOFT_TARGET = 240;
const MAX = 280;

export function ComposerDialog({
  open,
  onOpenChange,
  parentText,
  lockedBeat,
  onSubmit,
  storyId,
  cast = [],
}: {
  storyId?: string;
  cast?: { name: string; anchor: string }[];
  open: boolean;
  onOpenChange: (v: boolean) => void;
  parentText: string;
  lockedBeat?: string;
  onSubmit: (p: Proposal, stake: number) => void;
}) {
  const { user, openSignIn } = useFsUi();
  const { balance, isLoading: walletLoading } = useWallet();
  const [stake, setStake] = useState(0);
  const draftKey = `fs_draft_${(parentText || "root").slice(0, 40)}`;
  const [draft, setDraft] = useLocalState<string>(draftKey, "");
  const [text, setText] = useState("");
  const [beat, setBeat] = useState(lockedBeat ?? BEAT_TAGS[0]);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    if (open) {
      setText(draft || "");
      setBeat(lockedBeat ?? BEAT_TAGS[0]);
      setStake(0);
      setPreview(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, lockedBeat]);

  // auto-save draft (debounced via micro-delay)
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => setDraft(text), 300);
    return () => clearTimeout(id);
  }, [text, open, setDraft]);

  const count = text.length;
  const counterClass =
    count >= MAX
      ? "text-destructive"
      : count >= 260
        ? "text-accent"
        : count >= SOFT_TARGET
          ? "text-foreground/60"
          : "text-foreground/30";

  const meterPct = useMemo(() => Math.min(100, (count / SOFT_TARGET) * 100), [count]);

  const submit = () => {
    if (!text.trim()) return;
    if (!user) { openSignIn(); onOpenChange(false); return; }
    if (stake > 0 && (walletLoading || !canAffordProposalStake(stake, balance))) { toast.error("not enough stars."); return; }
    onSubmit(
      {
        id: `u-${Date.now()}`,
        text: text.trim(),
        author: user.handle,
        beat,
        votePct: 0,
      },
      stake,
    );
    setDraft("");
    onOpenChange(false);
  };

  const clearDraft = () => {
    setText("");
    setDraft("");
  };

  const hasDraft = draft && draft !== text;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-background border-foreground/10 w-[calc(100%-2rem)] sm:max-w-[440px] rounded-2xl max-h-[85dvh] flex flex-col gap-0 overflow-hidden p-0 [&>button]:size-8 [&>button]:grid [&>button]:place-items-center">
        <DialogHeader className="shrink-0 px-6 py-6 pr-16">
          <DialogTitle className="font-serif text-xl lowercase font-normal text-foreground/80">
            propose a branch
          </DialogTitle>
        </DialogHeader>

        <div className="min-h-0 min-w-0 overflow-y-auto px-6 pb-6 space-y-4">
          {hasDraft && text === "" && (
            <button
              onClick={() => setText(draft)}
              className="w-full text-left text-[11px] text-accent hover:text-foreground lowercase italic px-1"
            >
              ← restore draft ({draft.length} chars)
            </button>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] text-foreground/35 lowercase">
                {preview ? "preview" : "write"}
                <span className="text-foreground/25 ml-2 italic">**bold** *italic*</span>
              </span>
              <button
                onClick={() => setPreview((p) => !p)}
                disabled={!text.trim()}
                className={cn(
                  "flex items-center gap-1 text-[10px] lowercase px-2 py-0.5 rounded-full transition-colors",
                  text.trim()
                    ? "text-foreground/55 hover:text-foreground hover:bg-foreground/5"
                    : "text-foreground/20 cursor-not-allowed",
                )}
              >
                {preview ? <Pencil className="size-3" /> : <Eye className="size-3" />}
                {preview ? "edit" : "preview"}
              </button>
            </div>

            {cast.length > 0 && !preview && (
              <div className="flex flex-wrap items-center gap-1.5 mb-2" data-testid="composer-cast">
                <span className="text-[10px] tracking-widest uppercase text-foreground/40">cast</span>
                {cast.map((c) => (
                  <button key={c.name} type="button" title={c.anchor || undefined}
                    onClick={() => setText((prev) => (prev && !/\s$/.test(prev) ? `${prev} ${c.name}` : `${prev}${c.name}`).slice(0, MAX))}
                    className="px-2.5 py-0.5 rounded-full text-[11px] ring-1 ring-foreground/10 text-foreground/70 hover:text-foreground hover:ring-foreground/30 transition-colors">
                    {c.name}
                  </button>
                ))}
              </div>
            )}
            <div className="relative">
              {preview ? (
                <div className="min-h-[8rem] bg-foreground/[0.02] ring-1 ring-foreground/10 rounded-xl p-3 pb-7 text-[16px] font-book leading-relaxed text-foreground italic">
                  {renderMd(text) ?? <span className="text-foreground/25">nothing to preview</span>}
                </div>
              ) : (
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value.slice(0, MAX))}
                  placeholder={user ? "tap to write the next drop..." : "sign in to write the next drop..."}
                  rows={5}
                  className="w-full bg-foreground/[0.02] ring-1 ring-foreground/10 rounded-xl p-3 pb-7 text-[16px] font-book resize-none focus:outline-none focus:ring-foreground/30 placeholder:text-foreground/45 leading-relaxed"
                />
              )}
              <span className={cn("absolute bottom-2 right-3 text-[10px] font-mono tabular-nums", counterClass)}>
                {count}/{MAX}
              </span>
              {!preview && (
                <DictateButton
                  className="absolute top-2 right-2"
                  value={text}
                  onChange={setText}
                  maxLength={MAX}
                />
              )}
            </div>

            {/* soft target meter */}
            <div className="h-0.5 mt-1.5 bg-foreground/5 rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full transition-all duration-300",
                  count > MAX
                    ? "bg-destructive"
                    : count >= SOFT_TARGET
                      ? "bg-accent/70"
                      : "bg-foreground/30",
                )}
                style={{ width: `${meterPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between mt-1 text-[10px] text-foreground/30 lowercase">
              <span>{count < SOFT_TARGET ? `${SOFT_TARGET - count} to target` : "at target"}</span>
              {text.length > 0 && (
                <button onClick={clearDraft} className="hover:text-foreground/60">
                  clear draft
                </button>
              )}
            </div>
            {!preview && (
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <OpeningCliffhangerDialog text={text} setText={setText} parentText={parentText ?? ""} {...(storyId ? { storyId } : {})} />
                <SpellCheckButton text={text} setText={setText} />
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] text-foreground/35 lowercase">optional bet</span>
              <span className="text-[10px] text-foreground/45 lowercase tabular-nums">
                balance: {walletLoading ? "…" : balance.toLocaleString()} ★
              </span>
            </div>
            <div className="flex min-w-0 flex-nowrap gap-1.5 overflow-x-auto p-1 -mx-1" role="group" aria-label="proposal stake">
              {[0, ...PROPOSAL_STAKES].map((amount) => (
                <Button
                  key={amount}
                  variant="ghost"
                  onClick={() => setStake(amount)}
                  disabled={amount > 0 && !!user && (walletLoading || !canAffordProposalStake(amount, balance))}
                  aria-pressed={stake === amount}
                  aria-label={`stake ${amount} stars on your proposal`}
                  className={cn(
                    "h-auto shrink-0 whitespace-nowrap px-3 py-1 rounded-full text-[11px] tabular-nums ring-1 transition-colors",
                    stake === amount
                      ? "bg-accent/15 ring-accent/40 text-foreground"
                      : "ring-foreground/10 text-foreground/55 hover:ring-foreground/30",
                  )}
                >
                  {amount === 0 ? "no bet" : `${amount} ★`}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-foreground/5">
            <span className="text-[11px] text-foreground/45 lowercase">
              cost: <span className="text-foreground/80 tabular-nums">{stake} ★</span>
            </span>
            <div className="flex items-center gap-2">
              <Button variant="ghost"
                onClick={() => onOpenChange(false)}
                className="px-3 py-1.5 text-[12px] lowercase text-foreground/60 hover:text-foreground"
              >
                cancel
              </Button>
              <Button
                onClick={submit}
                disabled={!text.trim() || (!!user && (stake > 0 && (walletLoading || !canAffordProposalStake(stake, balance))))}
                className="bg-foreground text-background px-4 py-1.5 rounded-full text-[12px] font-medium lowercase hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {user ? "propose" : "sign in"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
