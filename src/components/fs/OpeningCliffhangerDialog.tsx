import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, Plus, RefreshCw, Sparkles, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useFsUi } from "@/components/fs/FsUiContext";
import { generateCliffhangersFn } from "@/lib/cliffhangers.functions";
import { appendCliffhanger, DROP_LIMIT, EXTRA_CLIFFHANGERS_COST } from "@/lib/cliffhangers";
import type { CastMember } from "@/lib/cast";
import { cn } from "@/lib/utils";

type Props = {
  text: string;
  setText: (value: string) => void;
  context?: { title: string; tagline: string; genres: string[]; cast: CastMember[] };
  parentText?: string;
  storyId?: string;
  /** Small pill that sits beside the dictation mic. */
  compact?: boolean;
};

export function OpeningCliffhangerDialog({ text, setText, context, parentText = "", storyId, compact = false }: Props) {
  const { user, openSignIn } = useFsUi();
  const qc = useQueryClient();
  const generate = useServerFn(generateCliffhangersFn);
  const [open, setOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [endings, setEndings] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const baseDraft = useRef(text);
  const output = useRef(text);
  const previousEndings = useRef<string[]>([]);
  const request = useRef(0);
  const hasGenerated = useRef(false);
  const tooLong = text.trim().length > DROP_LIMIT - 20;

  const run = async () => {
    if (!user || generating) return;
    const id = ++request.current;
    const paid = hasGenerated.current;
    setGenerating(true);
    setError(null);
    try {
      const result = await generate({ data: { text: baseDraft.current, parentText, ...(context ? { context } : {}), ...(storyId ? { storyId } : {}), paid, avoid: previousEndings.current } });
      if (id !== request.current) return;
      if (result.error) {
        setError("Cliffhanger suggestions are unavailable right now. Your drop is safe — try again or write your own ending.");
      } else {
        setEndings(result.endings);
        previousEndings.current = [...previousEndings.current, ...result.endings];
        hasGenerated.current = true;
        if (paid) void qc.invalidateQueries({ queryKey: ["wallet"] });
      }
    } catch {
      if (id === request.current) setError("We couldn’t find endings right now. Your drop is safe — try again or write your own ending.");
    } finally {
      if (id === request.current) setGenerating(false);
    }
  };

  const show = () => {
    if (text !== output.current) {
      baseDraft.current = text;
      output.current = text;
      setSelected(null);
      setEndings([]);
      setOpen(true);
      void run();
      return;
    }
    setOpen(true);
    if (!endings.length) void run();
  };

  return (
    <>
      <Button type="button" variant="outline" onClick={show} disabled={!text.trim() || (tooLong && !selected)} className={cn("rounded-full text-foreground border-border", compact ? "h-6 shrink-0 gap-1 px-2 text-[11px] [&_svg]:size-3" : "w-full min-w-0 h-9 px-2.5 text-xs")} title={tooLong ? "Leave at least 20 characters for an ending" : undefined}>
        <Sparkles className={compact ? "size-3" : "size-4"} /> Cliffhanger
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-lg max-h-[calc(100dvh-2rem)] rounded-lg p-0 flex flex-col gap-0 overflow-hidden border-border" onOpenAutoFocus={(event) => event.preventDefault()}>
          <div className="overflow-y-auto overscroll-contain px-5 pt-6 pb-5 sm:px-7">
            <div className="pr-8">
              <div className="flex items-center gap-2 text-muted-foreground mb-3"><Sparkles className="size-4" /><span className="text-xs uppercase tracking-widest">Leave a door open</span></div>
              <DialogTitle className="font-serif text-2xl font-normal tracking-normal leading-tight">What is a cliffhanger?</DialogTitle>
<DialogDescription className="sr-only">A cliffhanger stops a scene just as tension peaks, leaving readers wondering what happens next and giving writers a hook for their branch.</DialogDescription>
              <CoachingCards />
            </div>
            <div className="mt-5 border-t border-border pt-5">
              <h3 className="text-sm font-medium">Three possible endings</h3>
              <p className="mt-1 text-xs text-muted-foreground">Choose one to add to your drop. You can change your choice before closing.</p>
              <div className="mt-3 space-y-2" aria-live="polite" aria-busy={generating}>
                {generating && <div role="status" className="flex items-center gap-2 py-5 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin motion-reduce:animate-none" /> Finding three natural endings for your scene…</div>}
                {!generating && endings.map((ending, i) => {
                  const combined = appendCliffhanger(baseDraft.current, ending);
                  const chosen = selected === ending;
                  return <Button key={ending} type="button" variant="outline" disabled={combined === null} aria-pressed={chosen} aria-label={`Add cliffhanger ${i + 1}`} onClick={() => {
                    if (combined === null) return;
                    output.current = combined;
                    setText(combined);
                    setSelected(ending);
                  }} className={cn("h-auto min-h-20 w-full whitespace-normal justify-between items-start px-4 py-3 text-left border-border", chosen && "bg-accent text-accent-foreground border-foreground/40")}>
                    <span className="min-w-0"><span className="block font-serif text-base leading-relaxed font-normal">{ending}</span><span className="block mt-2 text-xs font-normal text-muted-foreground">{chosen ? "Added to your drop" : combined === null ? "Too long for this drop" : `${combined.length} / ${DROP_LIMIT} characters · fits your drop`}</span></span>
                    {chosen ? <Check className="mt-1" /> : <Plus className="mt-1" />}
                  </Button>;
                })}
                {!user && <div className="py-3"><p className="text-sm text-muted-foreground mb-3">Sign in for AI suggestions, or return to your drop and write your own ending.</p><Button type="button" variant="outline" onClick={() => { setOpen(false); openSignIn(); }}>Sign in for suggestions</Button></div>}
                {error && <p role="alert" className="text-sm leading-relaxed text-destructive">{error}</p>}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4 sm:px-7 bg-background">
            <Button type="button" variant="ghost" disabled={generating || !user} onClick={() => void run()} className="px-2 text-xs">
              <RefreshCw /> {hasGenerated.current ? "Try 3 more" : "Try again"}
              {hasGenerated.current && <span className="inline-flex items-center gap-1">· {EXTRA_CLIFFHANGERS_COST}<Star className="size-3" aria-label="stars" /></span>}
            </Button>
            <Button type="button" onClick={() => setOpen(false)}>Done</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

const COACHING = [
  "A cliffhanger stops a scene just as tension peaks.",
  "For example, a secret revealed, a difficult choice, or a door about to open.",
  "It leaves readers wondering what happens next — and gives other writers a hook for their own branch.",
];

function CoachingCards() {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setActive(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);
  const go = (i: number) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" });
  return (
    <div className="mt-3">
      <div ref={track} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="What a cliffhanger does">
        {COACHING.map((line, i) => (
          <p key={i} className="w-full shrink-0 snap-center pr-2 font-serif text-lg leading-relaxed text-foreground/85" aria-hidden={active !== i}>{line}</p>
        ))}
      </div>
      <div className="mt-3 flex justify-center gap-1.5">
        {COACHING.map((_, i) => (
          <button key={i} type="button" onClick={() => go(i)} aria-label={`Show card ${i + 1} of ${COACHING.length}`} aria-current={active === i}
            className={cn("h-1.5 rounded-full transition-all", active === i ? "w-4 bg-foreground" : "w-1.5 bg-muted-foreground/30")} />
        ))}
      </div>
    </div>
  );
}
