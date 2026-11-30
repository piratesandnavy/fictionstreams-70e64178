import { useState, useEffect, useMemo, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BEAT_TAGS, type Proposal } from "@/lib/mock-story";
import { useFsUi } from "./FsUiContext";
import { useLocalState } from "@/lib/use-local-state";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Eye, Pencil, Sparkles, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateCliffhangersFn } from "@/lib/cliffhangers.functions";
import { appendCliffhanger } from "@/lib/cliffhangers";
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
  const generateCliffhangers = useServerFn(generateCliffhangersFn);
  const [generating, setGenerating] = useState(false);
  const [suggestions, setSuggestions] = useState<{ draft: string; endings: string[] } | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const generationId = useRef(0);

  useEffect(() => {
    if (open) {
      setText(draft || "");
      setBeat(lockedBeat ?? BEAT_TAGS[0]);
      setStake(0);
      setPreview(false);
    }
    generationId.current += 1;
    setSuggestions(null);
    setGenerationError(null);
    setGenerating(false);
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
  const visibleEndings = suggestions?.draft === text ? suggestions.endings : [];

  const suggestEndings = async () => {
    if (!user) { openSignIn(); return; }
    if (!text.trim() || text.trim().length > MAX - 20 || generating) return;
    const id = ++generationId.current;
    const draftText = text;
    setGenerating(true);
    setGenerationError(null);
    setSuggestions(null);
    try {
      const result = await generateCliffhangers({ data: { text: draftText, parentText, ...(storyId ? { storyId } : {}) } });
      if (id !== generationId.current) return;
      if (result.error) setGenerationError(result.error);
      else setSuggestions({ draft: draftText, endings: result.endings });
    } catch {
      if (id === generationId.current) setGenerationError("couldn’t create endings right now. your draft is safe.");
    } finally {
      if (id === generationId.current) setGenerating(false);
    }
  };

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
                <div className="min-h-[8rem] bg-foreground/[0.02] ring-1 ring-foreground/10 rounded-xl p-3 pb-7 text-[15px] font-serif leading-snug text-foreground/85 italic">
                  {renderMd(text) ?? <span className="text-foreground/25">nothing to preview</span>}
                </div>
              ) : (
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value.slice(0, MAX))}
                  placeholder={user ? "tap to write the next drop..." : "sign in to write the next drop..."}
                  rows={5}
                  className="w-full bg-foreground/[0.02] ring-1 ring-foreground/10 rounded-xl p-3 pb-7 text-[15px] font-serif resize-none focus:outline-none focus:ring-foreground/30 placeholder:text-foreground/25 leading-snug"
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
          </div>

          <div>
            <div className="text-[10px] text-foreground/35 lowercase mb-1.5">drop</div>
            <div className="flex min-w-0 flex-nowrap gap-1.5 overflow-x-auto p-1 -mx-1" role="group" aria-label="drop type">
              {BEAT_TAGS.map((t) => {
                const active = beat === t;
                const disabled = !!lockedBeat && lockedBeat !== t;
                return (
                  <Button
                    key={t}
                    variant="ghost"
                    onClick={() => !disabled && setBeat(t)}
                    disabled={disabled}
                    className={cn(
                      "h-auto shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] lowercase ring-1 transition-colors",
                      active
                        ? "bg-foreground text-background ring-foreground"
                        : "ring-foreground/10 text-foreground/55 hover:ring-foreground/30",
                      disabled && "opacity-30 cursor-not-allowed",
                    )}
                  >
                    {t}
                  </Button>
                );
              })}
            </div>
            {lockedBeat && (
              <p className="text-[10px] text-foreground/35 lowercase mt-1.5 italic">
                round locked to {lockedBeat}.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Button
              variant="ghost"
              onClick={() => void suggestEndings()}
              disabled={generating || !text.trim() || text.trim().length > MAX - 20}
              title={text.trim().length > MAX - 20 ? "leave at least 20 characters for an ending" : undefined}
              className="w-full text-[12px] lowercase text-foreground/65 ring-1 ring-foreground/10"
            >
              {generating ? <Loader2 className="animate-spin motion-reduce:animate-none" /> : <Sparkles />}
              {generating ? "finding cliffhangers…" : "add three cliffhangers"}
            </Button>
            {generationError && <p role="alert" className="text-[11px] text-destructive">{generationError}</p>}
            <div aria-live="polite" className="space-y-1">
              {visibleEndings.map((ending, i) => (
                <Button
                  key={ending}
                  variant="ghost"
                  aria-label={`add cliffhanger ${i + 1}`}
                  onClick={() => {
                    const combined = appendCliffhanger(text, ending);
                    if (combined === null) return;
                    setText(combined);
                    setSuggestions(null);
                    setPreview(false);
                  }}
                  className="h-auto w-full justify-between whitespace-normal text-left px-3 py-2 font-serif text-[14px] font-normal text-foreground/75"
                >
                  <span><span className="block mb-1 font-sans text-[10px] uppercase text-muted-foreground">{["Reveal", "Danger", "Mystery"][i]}</span>{ending}</span><Plus className="shrink-0" />
                </Button>
              ))}
            </div>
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
