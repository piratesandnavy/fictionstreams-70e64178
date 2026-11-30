import { ProductionStage } from "./FilmCrew";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Clapperboard, Crown, ImageIcon, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { useFsUi } from "./FsUiContext";
import { useWallet } from "@/lib/use-wallet";
import { useEffect } from "react";
import { listMyVisualsFn, listVisualsFn, refreshVideoFn, unlockVisualFn } from "@/lib/visuals.functions";
import type { VisualDTO } from "@/lib/visuals.server";

export type Visual = VisualDTO;

/** Visuals for a drop or a whole story; signed-in callers get media they produced or unlocked. */
export function useVisuals(target: { branchId: string } | { storyId: string }) {
  const { user } = useFsUi();
  const pub = useServerFn(listVisualsFn);
  const mine = useServerFn(listMyVisualsFn);
  const refresh = useServerFn(refreshVideoFn);
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["drop-visuals", "branchId" in target ? target.branchId : `story:${target.storyId}`, user?.id ?? "anon"],
    queryFn: () => (user ? mine({ data: target }) : pub({ data: target })),
    refetchInterval: (query) => ((query.state.data ?? []).some((v) => v.status === "rendering") ? 10_000 : false),
  });
  // Producers drive their own rendering jobs to completion from whichever view is open.
  const renderingIds = (q.data ?? []).filter((v) => v.status === "rendering").map((v) => v.id).join(",");
  useEffect(() => {
    if (!renderingIds || !user) return;
    const t = setInterval(async () => {
      for (const id of renderingIds.split(",")) {
        const res = await refresh({ data: { visualId: id } }).catch(() => null);
        if (res?.status === "ready") toast.success("your video is ready");
        if (res?.status === "failed") toast.error("the video failed — your coins were returned");
        if (res && res.status !== "rendering") { qc.invalidateQueries({ queryKey: ["drop-visuals"] }); qc.invalidateQueries({ queryKey: ["wallet"] }); }
      }
    }, 10_000);
    return () => clearInterval(t);
  }, [renderingIds, user?.id]);
  return q;
}

export function useUnlockVisual() {
  const { user, openSignIn } = useFsUi();
  const qc = useQueryClient();
  const unlock = useServerFn(unlockVisualFn);
  const m = useMutation({
    mutationFn: (id: string) => unlock({ data: { visualId: id } }),
    onSuccess: (r) => {
      if (!r.ok) { toast.error("not enough stars"); return; }
      qc.invalidateQueries({ queryKey: ["drop-visuals"] });
      qc.invalidateQueries({ queryKey: ["wallet"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "couldn't unlock this visual"),
  });
  return { ...m, request: (id: string) => (user ? m.mutate(id) : openSignIn()) };
}

/** A ready visual, or its locked teaser with a one-tap star unlock. */
export function VisualFrame({ v, footer }: { v: Visual; footer?: React.ReactNode }) {
  const { balance } = useWallet();
  const { user } = useFsUi();
  const unlock = useUnlockVisual();
  const busy = unlock.isPending && unlock.variables === v.id;
  return (
    <figure className="rounded-xl overflow-hidden ring-1 ring-foreground/10 bg-foreground/[0.02] animate-in fade-in duration-500">
      {v.locked || !v.mediaUrl ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10 px-4 bg-linear-to-b from-foreground/[0.04] to-foreground/[0.08] text-center">
          {v.kind === "panel" ? <ImageIcon className="size-5 text-foreground/40" /> : <Clapperboard className="size-5 text-foreground/40" />}
          <p className="text-xs text-foreground/60 lowercase">{v.kind === "panel" ? "illustrated drop" : "animated scene"} · {v.style}</p>
          <button type="button" data-beat-action="unlock" disabled={busy || (!!user && balance < v.unlockPrice)}
            onClick={(e) => { e.stopPropagation(); unlock.request(v.id); }}
            className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-foreground text-background px-4 py-1.5 text-xs lowercase disabled:opacity-40">
            {busy ? <Loader2 className="size-3 animate-spin" /> : <Lock className="size-3" />}
            {user && balance < v.unlockPrice ? "not enough stars" : `unlock for ${v.unlockPrice} ★`}
          </button>
        </div>
      ) : v.kind === "panel" ? (
        <img src={v.mediaUrl} alt={`${v.style} panel for this drop`} className="w-full max-h-[480px] object-cover" loading="lazy" />
      ) : (
        <video src={v.mediaUrl} controls playsInline preload="metadata" className="w-full max-h-[480px] bg-black" />
      )}
      <figcaption className="flex items-center gap-2 px-3 py-2 text-[10px] lowercase text-foreground/50">
        {v.isFounding && <Crown className="size-3 text-accent" aria-label="founding producer" />}
        <span>produced by @{(v.producer ?? "reader").replace(/^@+/, "")}</span>
        <span className="text-foreground/30">· {v.style}{!v.isFounding && " · alt cut"}</span>
        {footer}
      </figcaption>
    </figure>
  );
}

/** Reader mode: the drop's top cut, inline under its text. */
export function ReaderDropVisual({ visuals }: { visuals: Visual[] }) {
  const top = visuals.find((v) => v.status === "ready");
  if (!top) return visuals.some((v) => v.status === "rendering") ? <div className="my-6 not-prose"><ProductionStage /></div> : null;
  return <div className="my-6 not-prose"><VisualFrame v={top} /></div>;
}
