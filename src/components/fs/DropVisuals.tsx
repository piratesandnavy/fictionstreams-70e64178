import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Clapperboard, Crown, Heart, ImageIcon, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useFsUi } from "./FsUiContext";
import { useWallet } from "@/lib/use-wallet";
import { createVisualFn, listVisualsFn, refreshVideoFn, visualCooldownFn, voteVisualFn } from "@/lib/visuals.functions";
import { FRAMINGS, MOODS, STYLES, VISUAL_COST, type VisualKind } from "@/lib/visual-ladder";

function Pills<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest text-foreground/40 mb-2">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)}
            className={cn("px-2.5 py-1 rounded-full text-xs lowercase ring-1 transition-colors",
              o === value ? "ring-accent bg-accent/10 text-foreground" : "ring-foreground/10 text-foreground/55 hover:ring-foreground/30")}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

function fmtWait(ms: number) {
  const m = Math.max(1, Math.ceil(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
}

export function DropVisuals({ branchId }: { branchId: string }) {
  const { user, openSignIn } = useFsUi();
  const qc = useQueryClient();
  const { balance } = useWallet();
  const list = useServerFn(listVisualsFn);
  const create = useServerFn(createVisualFn);
  const refresh = useServerFn(refreshVideoFn);
  const vote = useServerFn(voteVisualFn);
  const getCooldown = useServerFn(visualCooldownFn);
  const key = ["drop-visuals", branchId, user?.id ?? "anon"];

  const { data: cuts = [] } = useQuery({ queryKey: key, queryFn: () => list({ data: { branchId, userId: user?.id ?? null } }) });
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const [kind, setKind] = useState<VisualKind>("panel");
  const [style, setStyle] = useState<(typeof STYLES)[number]>(STYLES[0]);
  const [framing, setFraming] = useState<(typeof FRAMINGS)[number]>(FRAMINGS[0]);
  const [mood, setMood] = useState<(typeof MOODS)[number]>(MOODS[0]);

  const { data: cd } = useQuery({ queryKey: ["visual-cooldown", user?.id], queryFn: () => getCooldown(), enabled: open && !!user });

  const rendering = cuts.filter((c) => c.status === "rendering");
  useEffect(() => {
    if (!rendering.length) return;
    const t = setInterval(async () => {
      for (const r of rendering) {
        const res = await refresh({ data: { visualId: r.id } }).catch(() => null);
        if (res?.status === "ready") toast.success("your video is ready");
        if (res?.status === "failed") toast.error("the video failed — your coins were returned");
        if (res && res.status !== "rendering") { qc.invalidateQueries({ queryKey: ["drop-visuals", branchId] }); qc.invalidateQueries({ queryKey: ["wallet"] }); }
      }
    }, 10000);
    return () => clearInterval(t);
  }, [rendering.map((r) => r.id).join(","), branchId]);

  const make = useMutation({
    mutationFn: () => create({ data: { branchId, kind, style, framing, mood } }),
    onSuccess: (r) => {
      if (!r.ok) {
        toast.error(r.reason === "cooldown" ? `cooldown — next unlock in ${fmtWait((r.readyAt ?? 0) - Date.now())}` : "not enough coins");
        return;
      }
      toast.success(kind === "panel" ? "your panel is live" : "rendering your video — we'll show it here when it's done");
      setOpen(false); setIdx(0);
      qc.invalidateQueries({ queryKey: ["drop-visuals", branchId] });
      qc.invalidateQueries({ queryKey: ["wallet"] });
      qc.invalidateQueries({ queryKey: ["visual-cooldown"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "couldn't create the visual"),
  });

  const toggleVote = useMutation({
    mutationFn: (c: { id: string; votedByMe: boolean }) => vote({ data: { visualId: c.id, vote: !c.votedByMe } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["drop-visuals", branchId] }),
  });

  const ready = cuts.filter((c) => c.status === "ready");
  const cur = ready[Math.min(idx, ready.length - 1)];
  const cost = VISUAL_COST[kind];
  const locked = !!cd?.locked;

  return (
    <div className="mt-4">
      {cur && (
        <figure className="rounded-xl overflow-hidden ring-1 ring-foreground/10 bg-foreground/[0.02]">
          {cur.kind === "panel"
            ? <img src={cur.mediaUrl ?? ""} alt={`${cur.style} panel for this drop`} className="w-full max-h-[480px] object-cover" loading="lazy" />
            : <video src={cur.mediaUrl ?? ""} controls playsInline loop className="w-full max-h-[480px] bg-black" />}
          <figcaption className="flex items-center gap-2 px-3 py-2 text-[10px] lowercase text-foreground/50">
            {cur.isFounding && <Crown className="size-3 text-accent" aria-label="founding producer" />}
            <span>produced by @{cur.producer ?? "reader"}</span>
            <span className="text-foreground/30">· {cur.style}{!cur.isFounding && " · alt cut"}</span>
            <button onClick={() => (user ? toggleVote.mutate(cur) : openSignIn())} aria-label="vote for this cut"
              className={cn("ml-auto flex items-center gap-1", cur.votedByMe ? "text-accent" : "hover:text-foreground")}>
              <Heart className={cn("size-3", cur.votedByMe && "fill-current")} />{cur.votes}
            </button>
          </figcaption>
          {ready.length > 1 && (
            <div className="flex gap-1.5 px-3 pb-2">
              {ready.map((c, i) => (
                <button key={c.id} onClick={() => setIdx(i)} aria-label={`cut ${i + 1}`}
                  className={cn("h-1.5 rounded-full transition-all", i === idx ? "w-5 bg-accent" : "w-1.5 bg-foreground/20")} />
              ))}
            </div>
          )}
        </figure>
      )}
      {rendering.length > 0 && (
        <p className="mt-2 flex items-center gap-1.5 text-[10px] lowercase text-foreground/45"><Loader2 className="size-3 animate-spin" /> your video is rendering…</p>
      )}
      <button onClick={() => (user ? setOpen(true) : openSignIn())}
        className="mt-2 flex items-center gap-1 px-2 py-1 rounded-full text-[10px] lowercase ring-1 ring-foreground/5 text-foreground/45 hover:ring-foreground/20 hover:text-foreground/70">
        <Sparkles className="size-3" />{cur ? "direct an alt cut" : "bring this drop to life"}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="font-serif lowercase">direct this drop</DialogTitle></DialogHeader>
          <p className="text-xs text-foreground/50 -mt-2">
            {cuts.some((c) => c.isFounding && c.kind === kind) ? "a founding cut exists — yours will be an alternate cut readers can vote on." : "be the first — you'll get permanent founding producer credit."}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {(["panel", "video"] as const).map((k) => (
              <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}
                className={cn("flex items-center justify-center gap-2 rounded-lg py-3 text-sm lowercase ring-1", kind === k ? "ring-accent bg-accent/10" : "ring-foreground/10 text-foreground/60")}>
                {k === "panel" ? <ImageIcon className="size-4" /> : <Clapperboard className="size-4" />}{k} · {VISUAL_COST[k]} ★
              </button>
            ))}
          </div>
          <Pills label="style" options={STYLES} value={style} onChange={setStyle} />
          <Pills label="framing" options={FRAMINGS} value={framing} onChange={setFraming} />
          <Pills label="mood" options={MOODS} value={mood} onChange={setMood} />
          {locked ? (
            <div className="rounded-lg ring-1 ring-foreground/10 p-3 text-xs space-y-1">
              <p>cooldown — next unlock in <b>{fmtWait((cd?.readyAt ?? 0) - Date.now())}</b></p>
              <p className="text-foreground/50">pro ($4.99/month) removes cooldowns — coming soon.</p>
            </div>
          ) : (
            <p className="text-[11px] text-foreground/45">balance {balance.toLocaleString()} ★ · {cd ? `${cd.remaining} unlock${cd.remaining === 1 ? "" : "s"} left before a 4h cooldown` : ""}</p>
          )}
          <button disabled={make.isPending || locked || balance < cost} onClick={() => make.mutate()}
            className="w-full rounded-full bg-foreground text-background py-2.5 text-sm lowercase disabled:opacity-40 flex items-center justify-center gap-2">
            {make.isPending && <Loader2 className="size-4 animate-spin" />}
            {make.isPending ? (kind === "panel" ? "drawing…" : "starting…") : balance < cost ? "not enough coins" : `produce for ${cost} ★`}
          </button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
