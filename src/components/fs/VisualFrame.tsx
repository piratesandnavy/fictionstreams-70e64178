import { Link } from "@tanstack/react-router";
import { ProductionStage } from "./FilmCrew";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Crown,
  ImageIcon,
  Images,
  Loader2,
  Lock,
  Play,
  Star,
  X,
} from "lucide-react";
import { artStyleLabel } from "@/lib/art-styles";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useFsUi } from "./FsUiContext";
import { ReportButton } from "./ReportButton";
import { useWallet } from "@/lib/use-wallet";
import { useEffect, useState } from "react";
import {
  listMyVisualsFn,
  listVisualsFn,
  refreshVideoFn,
  unlockVisualFn,
} from "@/lib/visuals.functions";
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
    queryKey: [
      "drop-visuals",
      "branchId" in target ? target.branchId : `story:${target.storyId}`,
      user?.id ?? "anon",
    ],
    queryFn: () => (user ? mine({ data: target }) : pub({ data: target })),
    refetchInterval: (query) =>
      (query.state.data ?? []).some((v) => v.status === "rendering") ? 10_000 : false,
  });
  // Producers drive their own rendering jobs to completion from whichever view is open.
  const renderingIds = (q.data ?? [])
    .filter((v) => v.status === "rendering")
    .map((v) => v.id)
    .join(",");
  useEffect(() => {
    if (!renderingIds || !user) return;
    const t = setInterval(async () => {
      for (const id of renderingIds.split(",")) {
        const res = await refresh({ data: { visualId: id } }).catch(() => null);
        if (res?.status === "ready") toast.success("your video is ready");
        if (res?.status === "failed") toast.error("the video failed — your coins were returned");
        if (res && res.status !== "rendering") {
          qc.invalidateQueries({ queryKey: ["drop-visuals"] });
          qc.invalidateQueries({ queryKey: ["wallet"] });
        }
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
      if (!r.ok) {
        toast.error("not enough stars");
        return;
      }
      qc.invalidateQueries({ queryKey: ["drop-visuals"] });
      qc.invalidateQueries({ queryKey: ["wallet"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "couldn't unlock this visual"),
  });
  return { ...m, request: (id: string) => (user ? m.mutate(id) : openSignIn()) };
}

function StoryboardPanels({ urls, style }: { urls: string[]; style: string }) {
  const [index, setIndex] = useState(0);
  const current = urls[index] ?? urls[0]!;
  const isLast = index === urls.length - 1;
  const advance = () => setIndex((currentIndex) => (currentIndex + 1) % urls.length);
  return (
    <div data-beat-action="storyboard" className="select-none">
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          advance();
        }}
        aria-label={
          isLast ? "Replay storyboard" : `Show storyboard panel ${index + 2} of ${urls.length}`
        }
        className="relative block w-full cursor-pointer bg-foreground/[0.03] text-left"
      >
        <img
          src={current}
          alt={`${style} storyboard panel ${index + 1} of ${urls.length} for this drop`}
          width={1024}
          height={1536}
          className="max-h-[480px] w-full object-contain"
          loading="lazy"
          fetchPriority={index === 0 ? "auto" : "low"}
        />
        <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-background/90 px-2.5 py-1 text-[11px] font-medium tabular-nums ring-1 ring-foreground/10">
          Panel {index + 1} / {urls.length}
        </span>
        <span className="pointer-events-none absolute inset-x-3 bottom-3 mx-auto flex w-fit items-center gap-1.5 rounded-full bg-background/90 px-3 py-1.5 text-[11px] ring-1 ring-foreground/10">
          <Images className="size-3" />
          {isLast ? "Tap to replay" : "Tap for next panel"}
          <ChevronRight className="size-3" />
        </span>
      </button>
      <div className="flex items-center justify-center gap-2 border-t border-foreground/5 px-3 py-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Previous storyboard panel"
          disabled={index === 0}
          onClick={(event) => {
            event.stopPropagation();
            setIndex((value) => Math.max(0, value - 1));
          }}
          className="size-7"
        >
          <ChevronLeft className="size-4" />
        </Button>
        <div className="flex items-center gap-1.5" role="group" aria-label="Storyboard panels">
          {urls.map((_url, panelIndex) => (
            <button
              key={panelIndex}
              type="button"
              aria-label={`Show storyboard panel ${panelIndex + 1}`}
              aria-current={panelIndex === index ? "step" : undefined}
              onClick={(event) => {
                event.stopPropagation();
                setIndex(panelIndex);
              }}
              className={
                panelIndex === index
                  ? "h-1.5 w-5 rounded-full bg-accent"
                  : "h-1.5 w-1.5 rounded-full bg-foreground/20"
              }
            />
          ))}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={isLast ? "Replay storyboard" : "Next storyboard panel"}
          onClick={(event) => {
            event.stopPropagation();
            advance();
          }}
          className="size-7"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
      <p className="sr-only" aria-live="polite">
        Storyboard panel {index + 1} of {urls.length}
      </p>
    </div>
  );
}

/** A ready visual, or its locked teaser with a one-tap star unlock. */
export function VisualFrame({ v, footer }: { v: Visual; footer?: React.ReactNode }) {
  const { balance, isLoading: walletLoading } = useWallet();
  const { user, openStore, openSignIn } = useFsUi();
  const [now, setNow] = useState(0);
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (!v.adAccess?.readyAt) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [v.adAccess?.readyAt]);
  const wait =
    v.adAccess?.readyAt && now ? Math.max(0, Math.ceil((v.adAccess.readyAt - now) / 1000)) : null;
  const waitLabel =
    wait === null
      ? "…"
      : `${Math.floor(wait / 3600)}h ${Math.floor((wait % 3600) / 60)}m ${wait % 60}s`;
  const unlock = useUnlockVisual();
  const busy = unlock.isPending && unlock.variables === v.id;
  const cantAfford =
    (v.locked || !v.mediaUrl) && !walletLoading && (!user || balance < v.unlockPrice);
  const formatLabel =
    v.panelCount > 1 ? "Storyboard" : v.kind === "panel" ? "Illustrated" : "Animated";
  if (cantAfford && !opened) {
    return (
      <button
        type="button"
        data-testid="visual-whisper"
        aria-expanded={false}
        onClick={(e) => {
          e.stopPropagation();
          setOpened(true);
        }}
        className="group my-1 flex w-full items-center gap-2 py-1.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground/80 focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="h-px w-4 shrink-0 bg-border" aria-hidden />
        <Clapperboard className="size-3 shrink-0 text-accent" aria-hidden />
        <span className="min-w-0 truncate">
          {formatLabel}
          {v.producer ? ` by ${v.producer}` : ""}
          {v.castBy ? ` · Cast by ${v.castBy}` : ""} · {v.unlockPrice}★
        </span>
        <span className="h-px min-w-4 flex-1 bg-border" aria-hidden />
      </button>
    );
  }
  return (
    <figure className="relative rounded-xl overflow-hidden ring-1 ring-foreground/10 bg-foreground/[0.02] animate-in fade-in duration-500">
      {cantAfford && (
        <button
          type="button"
          aria-label="Fold away this visual"
          onClick={(e) => {
            e.stopPropagation();
            setOpened(false);
          }}
          className="absolute right-2 top-2 z-10 rounded-full p-1.5 text-muted-foreground hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      )}
      {v.locked || !v.mediaUrl ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10 px-4 bg-linear-to-b from-foreground/[0.04] to-foreground/[0.08] text-center">
          {v.panelCount > 1 ? (
            <Images className="size-5 text-foreground/40" />
          ) : v.kind === "panel" ? (
            <ImageIcon className="size-5 text-foreground/40" />
          ) : (
            <Clapperboard className="size-5 text-foreground/40" />
          )}
          <p className="text-xs text-foreground/60 lowercase">
            {v.panelCount > 1
              ? `${v.panelCount}-panel storyboard`
              : v.kind === "panel"
                ? "illustrated drop"
                : "animated scene"}{" "}
            · {v.style}
          </p>
          <Button
            type="button"
            data-beat-action="unlock"
            disabled={busy || (!!user && balance < v.unlockPrice)}
            onClick={(e) => {
              e.stopPropagation();
              unlock.request(v.id);
            }}
            className="mt-1 h-auto min-h-9 gap-1.5 rounded-full px-4 py-2 text-xs"
          >
            {busy ? <Loader2 className="size-3 animate-spin" /> : <Lock className="size-3" />}
            {user && balance < v.unlockPrice ? "not enough stars" : `unlock for ${v.unlockPrice} ★`}
          </Button>
          <Button
            variant="outline"
            className="h-auto min-h-9 max-w-full gap-2 whitespace-normal text-xs"
            disabled={!!user}
            onClick={(e) => {
              e.stopPropagation();
              openSignIn();
            }}
          >
            <Play className="size-3 shrink-0" />
            {!user
              ? "Sign in for visual passes"
              : wait !== null && wait > 0
                ? "Ad cooldown"
                : "Ad passes unavailable"}
          </Button>
          {user && (
            <p role="status" className="max-w-64 text-xs text-muted-foreground">
              {wait !== null && wait > 0
                ? `Next ad slot in ${waitLabel}. Stars still unlock this visual.`
                : "Rewarded ads aren’t available yet."}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={(e) => {
                e.stopPropagation();
                openStore();
              }}
            >
              <Star className="size-3" />
              Get Stars
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={(e) => {
                e.stopPropagation();
                openStore();
              }}
            >
              <Crown className="size-3" />
              Go Pro
            </Button>
          </div>
        </div>
      ) : v.panelUrls.length > 1 ? (
        <StoryboardPanels key={v.id} urls={v.panelUrls} style={v.style} />
      ) : v.kind === "panel" ? (
        <img
          src={v.mediaUrl}
          alt={`${v.style} panel for this drop`}
          width={1024}
          height={1536}
          className="w-full max-h-[480px] object-contain"
          loading="lazy"
        />
      ) : (
        <video
          src={v.mediaUrl}
          controls
          playsInline
          preload="none"
          className="w-full max-h-[480px] bg-foreground"
        />
      )}
      <figcaption className="px-3 py-3 text-xs">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-medium break-words">
              Produced by{" "}
              {v.producer ? (
                <Link
                  to="/u/$handle"
                  params={{ handle: v.producer.replace(/^@+/, "") }}
                  className="underline underline-offset-2"
                >
                  {v.producer}
                </Link>
              ) : (
                "reader"
              )}
            </p>
            {v.producerRank && (
              <p className="flex items-center gap-1 text-foreground/65">
                {v.producerRank.executive && <Crown className="size-3 text-accent" />}{" "}
                {v.producerRank.title}
              </p>
            )}
          </div>
          {footer}
          {!v.isMine && <ReportButton targetType="visual" targetId={v.id} />}
        </div>
        {v.isFounding && (
          <p className="mt-2 text-[11px] font-medium text-accent">
            Founding Producer · first{" "}
            {v.panelCount > 1 ? "storyboard" : v.kind === "panel" ? "panel" : "film clip"}
          </p>
        )}
        {v.castBy && (
          <p className="mt-2 text-[11px] text-foreground/65">
            Cast by{" "}
            <Link
              to="/u/$handle"
              params={{ handle: v.castBy.replace(/^@+/, "") }}
              className="underline underline-offset-2"
            >
              {v.castBy}
            </Link>
            {v.kind === "video" && " · 2★ per paid unlock"}
          </p>
        )}
        {v.author && (
          <p className="mt-2 text-[11px] text-foreground/65">
            Written by{" "}
            <Link
              to="/u/$handle"
              params={{ handle: v.author.replace(/^@+/, "") }}
              className="underline underline-offset-2"
            >
              {v.author}
            </Link>
            {v.kind === "video" && " · 3★ per paid unlock"}
          </p>
        )}
        <p className="mt-1 text-[11px] text-foreground/65">
          {artStyleLabel(v.style)} · {v.panelCount > 1 ? `${v.panelCount}-panel storyboard · ` : ""}
          {v.isFounding ? "Founding cut" : "Alternate cut"}
        </p>
      </figcaption>
    </figure>
  );
}

/** Reader mode: the drop's top cut, inline under its text. */
export function ReaderDropVisual({ visuals }: { visuals: Visual[] }) {
  const top = visuals.find((v) => v.status === "ready");
  if (!top)
    return visuals.some((v) => v.status === "rendering") ? (
      <div className="my-6 not-prose">
        <ProductionStage />
      </div>
    ) : null;
  return (
    <div className="my-6 not-prose">
      <VisualFrame v={top} />
    </div>
  );
}
