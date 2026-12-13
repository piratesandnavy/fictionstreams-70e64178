import { ProducerStudio } from "./ProducerStudio";
import { producerStudioFn } from "@/lib/producer-studio.functions";
import { FilmCrew, ProductionStage } from "./FilmCrew";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Clapperboard, Heart, ImageIcon, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useFsUi } from "./FsUiContext";
import { useWallet } from "@/lib/use-wallet";
import { VisualFrame, useVisuals } from "./VisualFrame";
import { createVisualFn, visualCooldownFn, visualCastFn, voteVisualFn } from "@/lib/visuals.functions";
import { Button } from "@/components/ui/button";
import { selectVisualCast } from "@/lib/visual-ladder";
import { MUSIC_MOODS, SCENE_MAX, STYLES, VISUAL_COST, type MusicMood, type VisualKind } from "@/lib/visual-ladder";
import { artStyleLabel } from "@/lib/art-styles";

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

export function DropVisuals({ branchId, dialogOnly = false, onClose }: { branchId: string; dialogOnly?: boolean; onClose?: () => void }) {
  const { user, openSignIn, openStore } = useFsUi();
  const qc = useQueryClient();
  const { balance } = useWallet();
  const create = useServerFn(createVisualFn);
  const vote = useServerFn(voteVisualFn);
  const getCooldown = useServerFn(visualCooldownFn);
  const getCast = useServerFn(visualCastFn);
  const getStudio = useServerFn(producerStudioFn);
  const { data: cuts = [] } = useVisuals({ branchId });
  const [open, setOpenState] = useState(dialogOnly && !!user);
  useEffect(() => { if (dialogOnly && !user) { openSignIn(); onClose?.(); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const setOpen = (v: boolean) => { setOpenState(v); if (!v) onClose?.(); };
  const studio = useQuery({ queryKey: ["producer-studio", { branchId }, user?.id], queryFn: () => getStudio({ data: { branchId } }), enabled: open && !!user });

  const [idx, setIdx] = useState(0);
  const [kind, setKind] = useState<VisualKind>("panel");
  const [style] = useState<(typeof STYLES)[number]>(STYLES[0]);
  const [scene, setScene] = useState("");
  const [music, setMusic] = useState<MusicMood>("cinematic strings");
  const [voice, setVoice] = useState(false);
  const [selectedCharacters, setSelectedCharacters] = useState<string[] | null>(null);
  const castQuery = useQuery({ queryKey: ["visual-cast", branchId, user?.id], queryFn: () => getCast({ data: { branchId } }), enabled: open && !!user });
  const cast = castQuery.data ?? [];
  const selectedCast = selectVisualCast(cast, selectedCharacters ?? undefined);

  const { data: cd } = useQuery({ queryKey: ["visual-cooldown", user?.id], queryFn: () => getCooldown(), enabled: open && !!user });

  const rendering = cuts.filter((c) => c.status === "rendering");

  const make = useMutation({
    mutationFn: () => create({ data: { branchId, kind, style, scene, music, voice, ...(selectedCharacters === null ? {} : { characters: selectedCharacters }) } }),
    onSuccess: (r) => {
      if (!r.ok) {
        toast.error(r.reason === "cooldown" ? `cooldown — next unlock in ${fmtWait((r.readyAt ?? 0) - Date.now())}` : "not enough coins");
        return;
      }
      toast.success(kind === "panel" ? "your panel is live" : "rendering your video — we'll show it here when it's done");
      setOpen(false); setIdx(0); setScene(""); setSelectedCharacters(null);
      qc.invalidateQueries({ queryKey: ["drop-visuals"] });
      qc.invalidateQueries({ queryKey: ["wallet"] });
      qc.invalidateQueries({ queryKey: ["visual-cooldown"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "couldn't create the visual"),
  });

  const toggleVote = useMutation({
    mutationFn: (c: { id: string; votedByMe: boolean }) => vote({ data: { visualId: c.id, vote: !c.votedByMe } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["drop-visuals"] }),
  });

  const ready = cuts.filter((c) => c.status === "ready");
  const cur = ready[Math.min(idx, ready.length - 1)];
  const cost = VISUAL_COST[kind];
  const locked = !!cd?.locked;

  return (
    <div className={dialogOnly ? "contents" : "mt-4"}>
      {!dialogOnly && cur && (
        <div>
          <VisualFrame v={cur} footer={
            <button onClick={() => (user ? toggleVote.mutate(cur) : openSignIn())} aria-label="vote for this cut"
              className={cn("ml-auto flex items-center gap-1", cur.votedByMe ? "text-accent" : "hover:text-foreground")}>
              <Heart className={cn("size-3", cur.votedByMe && "fill-current")} />{cur.votes}
            </button>} />
          {ready.length > 1 && (
            <div className="flex gap-1.5 px-3 pb-2">
              {ready.map((c, i) => (
                <button key={c.id} onClick={() => setIdx(i)} aria-label={`cut ${i + 1}`}
                  className={cn("h-1.5 rounded-full transition-all", i === idx ? "w-5 bg-accent" : "w-1.5 bg-foreground/20")} />
              ))}
            </div>
          )}
        </div>
      )}
      {!dialogOnly && rendering.length > 0 && (
        <div className="mt-3"><ProductionStage /></div>
      )}
      {!dialogOnly && <button onClick={() => (user ? setOpen(true) : openSignIn())}
        className="mt-2 flex items-center gap-1 px-2 py-1 rounded-full text-[10px] lowercase ring-1 ring-foreground/5 text-foreground/45 hover:ring-foreground/20 hover:text-foreground/70">
        <Sparkles className="size-3" />{cur ? "direct an alt cut" : "bring this drop to life"}
      </button>}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="flex items-center justify-center gap-2 font-serif italic text-3xl tracking-tight"><span className="grid place-items-center size-9 rounded-full bg-accent/15 text-accent -rotate-6"><Clapperboard className="size-5" /></span>Producer <span className="text-accent">Studio</span></DialogTitle></DialogHeader>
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
          <ProducerStudio target={{ branchId }} label="Character Sheet" />
          {make.isPending ? <FilmCrew /> : (<>
          <p className="text-xs text-muted-foreground">Style · {artStyleLabel(studio.data?.activeStyle ?? style)} <span className="text-foreground/65">— set by the story and character sheet</span></p>
          {kind === "video" && <>
            <Pills label="music" options={MUSIC_MOODS} value={music} onChange={setMusic} />
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} className="size-4 accent-[var(--color-accent)]" />
              Add voice narration
            </label>
          </>}
          {castQuery.isLoading && <p role="status" className="text-xs text-muted-foreground">Loading cast…</p>}
          {castQuery.isError && <Button variant="ghost" size="sm" onClick={() => void castQuery.refetch()}>Retry loading cast</Button>}
          {cast.length > 0 && <div className="space-y-2">
            <p className="text-[10px] uppercase tracking-widest text-foreground/40">scene cast</p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Scene cast">
              {cast.map((member) => {
                const selected = selectedCast.some((c) => c.name === member.name);
                return <Button key={member.name} variant="ghost" size="sm" aria-pressed={selected}
                  onClick={() => setSelectedCharacters(selected ? selectedCast.filter((c) => c.name !== member.name).map((c) => c.name) : [...selectedCast.map((c) => c.name), member.name])}
                  className={cn("ring-1", selected ? "ring-accent bg-accent/10" : "ring-foreground/10 text-muted-foreground")}>
                  {member.name}
                </Button>;
              })}
            </div>
            <dl className="space-y-1.5">
              {selectedCast.map((member) => <div key={member.name} className="text-xs leading-relaxed">
                <dt className="inline font-medium">{member.name} </dt>
                <dd className="inline text-muted-foreground">{member.anchor || "Appearance not yet defined"}</dd>
              </div>)}
            </dl>
          </div>}
          <div className="space-y-1.5">
            <label htmlFor="scene-detail" className="text-[10px] uppercase tracking-widest text-foreground/40">describe the scene · optional</label>
            <textarea id="scene-detail" value={scene} rows={3} maxLength={SCENE_MAX}
              onChange={(e) => setScene(e.target.value.slice(0, SCENE_MAX))}
              placeholder="e.g. Rostam kneels in the dust at dusk, sword lowered, wind tearing at his cloak"
              className="w-full resize-none rounded-lg bg-transparent ring-1 ring-foreground/10 focus:ring-accent outline-hidden p-3 text-sm" />
            <p className="text-right text-[10px] text-foreground/35">{scene.length}/{SCENE_MAX}</p>
          </div>
          </>)}
          {locked ? (
            <div className="rounded-lg ring-1 ring-foreground/10 p-3 text-xs space-y-1">
              <p>cooldown — next unlock in <b>{fmtWait((cd?.readyAt ?? 0) - Date.now())}</b></p>
              <p className="text-foreground/50">pro ($4.99/month) removes cooldowns — coming soon.</p>
            </div>
          ) : (
            <p className="text-[11px] text-foreground/45">balance {balance.toLocaleString()} ★ · {cd ? `${cd.remaining} unlock${cd.remaining === 1 ? "" : "s"} left before a 4h cooldown` : ""}</p>
          )}
          <Button disabled={make.isPending || locked || balance < cost} onClick={() => make.mutate()}
            className="w-full rounded-full bg-foreground text-background py-2.5 text-sm lowercase disabled:opacity-40 flex items-center justify-center gap-2">
            {make.isPending && <Loader2 className="size-4 animate-spin" />}
            {make.isPending ? (kind === "panel" ? "drawing…" : "starting…") : balance < cost ? "not enough coins" : `produce for ${cost} ★`}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
