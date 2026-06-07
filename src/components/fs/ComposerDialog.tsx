import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BEAT_TAGS, type Proposal } from "@/lib/mock-story";
import { useFsUi } from "./FsUiContext";
import { useWallet } from "@/lib/use-wallet";
import { useLocalState } from "@/lib/use-local-state";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Eye, Pencil } from "lucide-react";

const STAKES = [5, 10, 25, 50, 100, 200];
const SOFT_TARGET = 240;
const MAX = 280;

// minimal inline markdown: **bold**, *italic*, _italic_
function renderMd(text: string): React.ReactNode {
  if (!text) return null;
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) out.push(<strong key={i++}>{tok.slice(2, -2)}</strong>);
    else out.push(<em key={i++}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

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
  const draftKey = `fs_draft_${(parentText || "root").slice(0, 40)}`;
  const [draft, setDraft] = useLocalState<string>(draftKey, "");
  const [text, setText] = useState("");
  const [beat, setBeat] = useState(lockedBeat ?? BEAT_TAGS[0]);
  const [stake, setStake] = useState(10);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    if (open) {
      setText(draft || "");
      setBeat(lockedBeat ?? BEAT_TAGS[0]);
      setStake(10);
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
    if (stake > balance) { toast.error("not enough stars."); return; }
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
    setDraft("");
    toast(`staked ${stake} ★ on your branch.`);
    onOpenChange(false);
  };

  const clearDraft = () => {
    setText("");
    setDraft("");
  };

  const hasDraft = draft && draft !== text;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-background border-foreground/10 sm:max-w-[440px] rounded-2xl max-h-[85dvh] overflow-y-auto">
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

            <div className="relative">
              {preview ? (
                <div className="min-h-[8rem] bg-foreground/[0.02] ring-1 ring-foreground/10 rounded-xl p-3 pb-7 text-[15px] font-serif leading-snug text-foreground/85 italic">
                  {renderMd(text) ?? <span className="text-foreground/25">nothing to preview</span>}
                </div>
              ) : (
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value.slice(0, MAX))}
                  placeholder={user ? "tap to write the next beat..." : "sign in to write the next beat..."}
                  rows={5}
                  className="w-full bg-foreground/[0.02] ring-1 ring-foreground/10 rounded-xl p-3 pb-7 text-[15px] font-serif resize-none focus:outline-none focus:ring-foreground/30 placeholder:text-foreground/25 leading-snug"
                />
              )}
              <span className={cn("absolute bottom-2 right-3 text-[10px] font-mono tabular-nums", counterClass)}>
                {count}/{MAX}
              </span>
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
                balance: {balance.toLocaleString()} ★
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {STAKES.map((s) => {
                const active = stake === s;
                const tooMuch = s > balance;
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
                disabled={!text.trim() || (!!user && stake > balance)}
                className="bg-foreground text-background px-4 py-1.5 rounded-full text-[12px] font-medium lowercase hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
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
