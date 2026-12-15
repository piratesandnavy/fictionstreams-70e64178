import { ProducerStudio } from "./ProducerStudio";
import { producerStudioFn } from "@/lib/producer-studio.functions";
import { FilmCrew, ProductionStage } from "./FilmCrew";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Check,
  Clapperboard,
  Heart,
  ImageIcon,
  Images,
  Loader2,
  Lock,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useFsUi } from "./FsUiContext";
import { useWallet } from "@/lib/use-wallet";
import { VisualFrame, useVisuals } from "./VisualFrame";
import {
  createVisualFn,
  visualCooldownFn,
  visualCastFn,
  voteVisualFn,
} from "@/lib/visuals.functions";
import { Button } from "@/components/ui/button";
import { selectVisualCast, unlockSplit } from "@/lib/visual-ladder";
import {
  MUSIC_MOODS,
  SCENE_MAX,
  VISUAL_COST,
  productionCost,
  storyboardBeatLabels,
  type MusicMood,
  type ProductionKind,
  type StoryboardPanelCount,
} from "@/lib/visual-ladder";
import { artStyleLabel, DEFAULT_ART_STYLE, isProArtStyle } from "@/lib/art-styles";
import { CAST_ROYALTY, deckLabel, defaultDeck } from "@/lib/producer-studio";

function Pills<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest text-foreground/65 mb-2">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={o === value}
            onClick={() => onChange(o)}
            className={cn(
              "px-2.5 py-1 rounded-full text-xs lowercase ring-1 transition-colors",
              o === value
                ? "ring-accent bg-accent/10 text-foreground"
                : "ring-foreground/10 text-foreground/65 hover:ring-foreground/30",
            )}
          >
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

export function DropVisuals({
  branchId,
  dialogOnly = false,
  onClose,
}: {
  branchId: string;
  dialogOnly?: boolean;
  onClose?: () => void;
}) {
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
  useEffect(() => {
    if (dialogOnly && !user) {
      openSignIn();
      onClose?.();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const setOpen = (v: boolean) => {
    setOpenState(v);
    if (!v) onClose?.();
  };
  const studio = useQuery({
    queryKey: ["producer-studio", { branchId }, user?.id],
    queryFn: () => getStudio({ data: { branchId } }),
    enabled: open && !!user,
  });

  const [idx, setIdx] = useState(0);
  const [kind, setKind] = useState<ProductionKind>("panel");
  const [panelCount, setPanelCount] = useState<StoryboardPanelCount>(2);
  const [panelDirections, setPanelDirections] = useState<string[]>(["", "", ""]);
  const style = DEFAULT_ART_STYLE;
  // undefined = not chosen yet, so the producer's own (else the author's) deck is used.
  const [deckChoice, setDeckChoice] = useState<string | undefined>(undefined);
  const decks = studio.data?.decks ?? [];
  const deck = decks.find((d) => d.id === deckChoice) ?? defaultDeck(decks);
  const borrowedDeck = !!deck && !deck.isMine;
  const [scene, setScene] = useState("");
  const [music, setMusic] = useState<MusicMood>("cinematic strings");
  const [voice, setVoice] = useState(false);
  const [selectedCharacters, setSelectedCharacters] = useState<string[] | null>(null);
  const castQuery = useQuery({
    queryKey: ["visual-cast", branchId, user?.id],
    queryFn: () => getCast({ data: { branchId } }),
    enabled: open && !!user,
  });
  const cast = castQuery.data ?? [];
  const selectedCast = selectVisualCast(cast, selectedCharacters ?? undefined);

  const { data: cd } = useQuery({
    queryKey: ["visual-cooldown", user?.id],
    queryFn: () => getCooldown(),
    enabled: open && !!user,
  });

  const rendering = cuts.filter((c) => c.status === "rendering");

  const make = useMutation({
    mutationFn: () =>
      create({
        data: {
          branchId,
          kind,
          panelCount,
          panelDirections: kind === "storyboard" ? panelDirections.slice(0, panelCount) : [],
          style,
          ...(deck ? { deckId: deck.id } : {}),
          scene,
          music,
          voice,
          ...(selectedCharacters === null ? {} : { characters: selectedCharacters }),
        },
      }),
    onSuccess: (r) => {
      if (!r.ok) {
        toast.error(
          r.reason === "cooldown"
            ? `cooldown — next unlock in ${fmtWait((r.readyAt ?? 0) - Date.now())}`
            : "not enough coins",
        );
        return;
      }
      toast.success(
        kind === "panel"
          ? "your panel is live"
          : kind === "storyboard"
            ? `your ${panelCount}-panel storyboard is live`
            : "rendering your video — we'll show it here when it's done",
      );
      setOpen(false);
      setIdx(0);
      setScene("");
      setSelectedCharacters(null);
      setPanelCount(2);
      setPanelDirections(["", "", ""]);
      qc.invalidateQueries({ queryKey: ["drop-visuals"] });
      qc.invalidateQueries({ queryKey: ["wallet"] });
      qc.invalidateQueries({ queryKey: ["visual-cooldown"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "couldn't create the visual"),
  });

  const toggleVote = useMutation({
    mutationFn: (c: { id: string; votedByMe: boolean }) =>
      vote({ data: { visualId: c.id, vote: !c.votedByMe } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["drop-visuals"] }),
  });

  const ready = cuts.filter((c) => c.status === "ready");
  const cur = ready[Math.min(idx, ready.length - 1)];
  const storedKind = kind === "storyboard" ? "panel" : kind;
  const cost = productionCost(kind, panelCount);
  const formatName =
    kind === "storyboard" ? "Storyboard" : kind === "panel" ? "Panel" : "Film Clip";
  const locked = !!cd?.locked;
  const sceneStyle = deck?.style ?? studio.data?.storyStyle ?? DEFAULT_ART_STYLE;
  const styleLocked = !!studio.data && isProArtStyle(sceneStyle) && !studio.data.isPro;
  const openSceneStore = () => {
    setOpen(false);
    openStore();
  };
  const refsReady = selectedCast.filter((member) =>
    deck?.cards.some(
      (card) => card.name.toLowerCase() === member.name.toLowerCase() && card.status === "ready",
    ),
  );

  return (
    <div className={dialogOnly ? "contents" : "mt-4"}>
      {!dialogOnly && cur && (
        <div>
          <VisualFrame
            v={cur}
            footer={
              <button
                onClick={() => (user ? toggleVote.mutate(cur) : openSignIn())}
                aria-label="vote for this cut"
                className={cn(
                  "ml-auto flex items-center gap-1",
                  cur.votedByMe ? "text-accent" : "hover:text-foreground",
                )}
              >
                <Heart className={cn("size-3", cur.votedByMe && "fill-current")} />
                {cur.votes}
              </button>
            }
          />
          {ready.length > 1 && (
            <div className="flex gap-1.5 px-3 pb-2">
              {ready.map((c, i) => (
                <button
                  key={c.id}
                  onClick={() => setIdx(i)}
                  aria-label={`cut ${i + 1}`}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    i === idx ? "w-5 bg-accent" : "w-1.5 bg-foreground/20",
                  )}
                />
              ))}
            </div>
          )}
        </div>
      )}
      {!dialogOnly && rendering.length > 0 && (
        <div className="mt-3">
          <ProductionStage />
        </div>
      )}
      {!dialogOnly && (
        <button
          onClick={() => (user ? setOpen(true) : openSignIn())}
          className="mt-2 flex items-center gap-1 px-2 py-1 rounded-full text-[10px] lowercase ring-1 ring-foreground/5 text-foreground/45 hover:ring-foreground/20 hover:text-foreground/70"
        >
          <Sparkles className="size-3" />
          {cur ? "direct an alt cut" : "bring this drop to life"}
        </button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] overflow-hidden rounded-xl flex flex-col gap-3 p-5">
          <div className="min-h-0 overflow-y-auto space-y-4 pr-1">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 font-serif text-3xl tracking-tight">
                <Clapperboard className="size-6 text-accent" />
                Producer Cut
              </DialogTitle>
              <DialogDescription className="text-xs text-foreground/65">
                Direct this scene. The story stays canon; your cut brings it to the screen.
              </DialogDescription>
            </DialogHeader>
            {studio.data?.canonText && (
              <details className="rounded-lg bg-foreground/[0.03] p-3">
                <summary className="cursor-pointer text-xs font-medium">
                  The canon drop · read source
                </summary>
                <p className="mt-2 font-book text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                  {studio.data.canonText}
                </p>
              </details>
            )}
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Scene format">
              {(["panel", "storyboard", "video"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={kind === k}
                  onClick={() => setKind(k)}
                  disabled={make.isPending}
                  className={cn(
                    "flex min-w-0 flex-col items-start gap-1 rounded-lg p-2.5 text-left ring-1",
                    kind === k
                      ? "ring-accent bg-accent/10"
                      : "ring-foreground/15 text-foreground/65",
                  )}
                >
                  <span className="flex items-center gap-1.5 text-xs font-medium sm:text-sm">
                    {k === "panel" ? (
                      <ImageIcon className="size-4 shrink-0" />
                    ) : k === "storyboard" ? (
                      <Images className="size-4 shrink-0" />
                    ) : (
                      <Clapperboard className="size-4 shrink-0" />
                    )}
                    {k === "panel" ? "Panel" : k === "storyboard" ? "Storyboard" : "Film Clip"}
                  </span>
                  <span className="text-[11px] font-medium text-foreground">
                    {k === "storyboard" ? "100–150★" : `${VISUAL_COST[k]}★`}
                  </span>
                  <span className="text-[10px] leading-snug">
                    {k === "panel"
                      ? "One moment"
                      : k === "storyboard"
                        ? "2–3 sequential stills"
                        : "A short cinematic scene"}
                  </span>
                </button>
              ))}
            </div>
            {make.isPending ? (
              <FilmCrew />
            ) : (
              <>
                {studio.isPending && (
                  <p role="status" className="text-xs text-foreground/65">
                    Loading scene continuity…
                  </p>
                )}
                {studio.isError && (
                  <Button variant="outline" size="sm" onClick={() => void studio.refetch()}>
                    Retry loading continuity
                  </Button>
                )}
                {studio.data && decks.length === 0 && (
                  <div className="flex items-center gap-2 rounded-lg ring-1 ring-foreground/10 px-3 py-2 text-xs">
                    <Lock className="size-3 shrink-0 text-accent" />
                    <span>
                      Style · <b>{artStyleLabel(sceneStyle)}</b>
                      <span className="block text-foreground/65">
                        No cast deck yet · start one in Character Sheet to lock likenesses
                      </span>
                    </span>
                  </div>
                )}
                {decks.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="text-xs font-medium">Cast deck · look and likenesses</h3>
                    <div className="space-y-1.5" role="radiogroup" aria-label="Cast deck">
                      {decks.map((item) => {
                        const selected = deck?.id === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            data-testid="cut-deck"
                            onClick={() => setDeckChoice(item.id)}
                            className={cn(
                              "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs ring-1",
                              selected ? "ring-accent bg-accent/10" : "ring-foreground/15",
                            )}
                          >
                            <Check
                              className={cn("size-3 shrink-0 text-accent", !selected && "invisible")}
                            />
                            <span className="min-w-0 flex-1">
                              <b className="font-medium">{deckLabel(item)}</b>
                              <span className="text-foreground/65">
                                {" "}
                                · {artStyleLabel(item.style)}
                                {item.isMine ? " · yours" : item.owner ? ` · by ${item.owner}` : ""}
                              </span>
                              {!item.isMine && kind === "video" && (
                                <span className="block text-[11px] text-foreground/65">
                                  Its owner earns {CAST_ROYALTY}★ of your 9★ per unlock
                                </span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}
                {castQuery.isLoading && (
                  <p role="status" className="text-xs text-foreground/65">
                    Loading cast…
                  </p>
                )}
                {castQuery.isError && (
                  <Button variant="outline" size="sm" onClick={() => void castQuery.refetch()}>
                    Retry loading cast
                  </Button>
                )}
                {cast.length > 0 && (
                  <section className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-medium">Who is in this scene?</h3>
                      <span className="text-[11px] text-foreground/65">
                        {selectedCast.length} selected
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Scene cast">
                      {cast.map((member) => {
                        const selected = selectedCast.some((c) => c.name === member.name);
                        return (
                          <Button
                            key={member.name}
                            variant="ghost"
                            size="sm"
                            aria-pressed={selected}
                            onClick={() =>
                              setSelectedCharacters(
                                selected
                                  ? selectedCast
                                      .filter((c) => c.name !== member.name)
                                      .map((c) => c.name)
                                  : [...selectedCast.map((c) => c.name), member.name],
                              )
                            }
                            className={cn(
                              "gap-1 ring-1",
                              selected
                                ? "ring-accent bg-accent/10"
                                : "ring-foreground/15 text-foreground/65",
                            )}
                          >
                            {selected && <Check className="size-3" />}
                            {member.name}
                          </Button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] leading-relaxed text-foreground/65">
                      {selectedCast.length === 0
                        ? "No named characters selected · direct the setting instead."
                        : `${refsReady.length} of ${selectedCast.length} selected characters have ready portraits. Others use saved appearance descriptions.`}
                    </p>
                    <details className="text-xs">
                      <summary className="cursor-pointer text-foreground/65">
                        Review character continuity
                      </summary>
                      <dl className="mt-2 space-y-2">
                        {selectedCast.map((member) => (
                          <div key={member.name}>
                            <dt className="font-medium">
                              {member.name}
                              {refsReady.some((c) => c.name === member.name) && (
                                <span className="ml-2 text-accent">Portrait ready</span>
                              )}
                            </dt>
                            <dd className="mt-0.5 leading-relaxed text-foreground/65">
                              {deck?.cards.find(
                                (c) =>
                                  c.name.toLowerCase() === member.name.toLowerCase() &&
                                  c.status === "ready",
                              )?.anchor ||
                                member.anchor ||
                                "Appearance not yet defined"}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </details>
                  </section>
                )}
                {castQuery.isSuccess && cast.length === 0 && (
                  <p className="text-xs text-foreground/65">
                    No named cast yet. You can still direct this scene from the canon text.
                  </p>
                )}
                <ProducerStudio target={{ branchId }} label="Character Sheet" />
                {kind === "storyboard" && (
                  <section className="space-y-3 rounded-lg ring-1 ring-foreground/10 p-3">
                    <div>
                      <h3 className="text-xs font-medium">Storyboard length</h3>
                      <p className="mt-0.5 text-[11px] text-foreground/65">
                        One continuous sequence in a single reader frame.
                      </p>
                    </div>
                    <div
                      className="grid grid-cols-2 gap-2"
                      role="group"
                      aria-label="Storyboard length"
                    >
                      {([2, 3] as const).map((count) => (
                        <Button
                          key={count}
                          type="button"
                          variant="outline"
                          aria-pressed={panelCount === count}
                          disabled={make.isPending}
                          onClick={() => setPanelCount(count)}
                          className={cn(
                            "h-auto py-2 text-xs",
                            panelCount === count && "ring-accent bg-accent/10",
                          )}
                        >
                          {count} panels · {productionCost("storyboard", count)}★
                        </Button>
                      ))}
                    </div>
                    <div className="space-y-3">
                      {storyboardBeatLabels(panelCount).map((beat, index) => (
                        <div key={beat} className="space-y-1.5">
                          <label
                            htmlFor={`storyboard-panel-${index + 1}`}
                            className="text-xs font-medium"
                          >
                            Panel {index + 1} · {beat}
                            <span className="font-normal text-foreground/65"> · optional</span>
                          </label>
                          <textarea
                            id={`storyboard-panel-${index + 1}`}
                            value={panelDirections[index] ?? ""}
                            rows={2}
                            maxLength={SCENE_MAX}
                            disabled={make.isPending}
                            onChange={(event) =>
                              setPanelDirections((current) =>
                                current.map((direction, i) =>
                                  i === index ? event.target.value.slice(0, SCENE_MAX) : direction,
                                ),
                              )
                            }
                            placeholder={
                              index === 0
                                ? "The opening image…"
                                : index === panelCount - 1
                                  ? "The final image or cliffhanger…"
                                  : "The turning point…"
                            }
                            className="w-full resize-none rounded-lg bg-transparent ring-1 ring-foreground/15 focus:ring-accent outline-hidden p-3 text-sm"
                          />
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] leading-relaxed text-foreground/65">
                      Blank beats follow the canon. Every panel uses the same locked style and
                      selected cast; visual continuity is guided, not guaranteed.
                    </p>
                  </section>
                )}
                <div className="space-y-1.5">
                  <label htmlFor="scene-detail" className="text-xs font-medium">
                    {kind === "storyboard" ? "Overall sequence direction" : "Your scene direction"}{" "}
                    · optional
                  </label>
                  <textarea
                    id="scene-detail"
                    value={scene}
                    rows={3}
                    maxLength={SCENE_MAX}
                    aria-describedby="scene-help scene-count"
                    onChange={(e) => setScene(e.target.value.slice(0, SCENE_MAX))}
                    placeholder="Describe the moment, setting, light or movement you want to see…"
                    className="w-full resize-none rounded-lg bg-transparent ring-1 ring-foreground/15 focus:ring-accent outline-hidden p-3 text-sm"
                  />
                  <div className="flex items-start justify-between gap-3 text-[11px] text-foreground/65">
                    <p id="scene-help">
                      Leave blank to follow the drop. Direction cannot rewrite canon or character
                      appearances.
                    </p>
                    <span id="scene-count" className="shrink-0">
                      {scene.length}/{SCENE_MAX}
                    </span>
                  </div>
                </div>
                {kind === "video" && (
                  <details className="rounded-lg ring-1 ring-foreground/10 p-3">
                    <summary className="cursor-pointer text-xs font-medium">
                      Sound & narration
                    </summary>
                    <div className="mt-3 space-y-3">
                      <Pills
                        label="Music"
                        options={MUSIC_MOODS}
                        value={music}
                        onChange={setMusic}
                      />
                      <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={voice}
                          onChange={(e) => setVoice(e.target.checked)}
                          className="size-4 accent-[var(--color-accent)]"
                        />
                        Add voice narration
                      </label>
                    </div>
                  </details>
                )}
                <div className="rounded-lg bg-accent/5 p-3 text-xs leading-relaxed">
                  <p className="font-medium">
                    {cuts.some((c) => c.isFounding && c.kind === storedKind)
                      ? "Alternate cut · readers can vote on your version"
                      : "First cut · earn permanent Founding Producer credit"}
                  </p>
                  <p className="mt-1 text-foreground/65">
                    Produced by you · original writer stays credited. You earn{" "}
                    {unlockSplit(storedKind, borrowedDeck).producer}★ per paid{" "}
                    {kind === "storyboard" ? "storyboard" : kind === "panel" ? "panel" : "clip"}{" "}
                    unlock.{kind === "storyboard" && " One unlock opens the whole sequence."}
                    {kind === "video" && " The drop’s writer earns 3★."}
                  </p>
                </div>
              </>
            )}
          </div>
          <div className="shrink-0 bg-background pt-2 space-y-2">
            {locked ? (
              <p role="status" className="text-xs text-foreground/65">
                Generation cooldown · next slot in {fmtWait((cd?.readyAt ?? 0) - Date.now())}. Pro
                removes this cooldown, not production costs.
              </p>
            ) : (
              <p className="text-[11px] text-foreground/65">
                Your balance · {balance.toLocaleString()}★
                {cd && cd.remaining < 99 ? ` · ${cd.remaining} productions before cooldown` : ""}
              </p>
            )}
            <Button
              disabled={
                make.isPending ||
                studio.isPending ||
                studio.isError ||
                castQuery.isPending ||
                castQuery.isError ||
                !cd
              }
              onClick={() =>
                locked || styleLocked || balance < cost ? openSceneStore() : make.mutate()
              }
              className="w-full rounded-full gap-2"
            >
              {make.isPending && <Loader2 className="size-4 animate-spin" />}
              {make.isPending
                ? kind === "panel"
                  ? "Drawing your panel…"
                  : kind === "storyboard"
                    ? `Drawing ${panelCount} panels…`
                    : "Starting your clip…"
                : styleLocked
                  ? "View Pro style access"
                  : locked
                    ? "View Pro cooldown perks"
                    : balance < cost
                      ? `Get Stars · ${cost}★ needed`
                      : `Produce ${formatName} · ${cost}★`}
            </Button>
            <p className="text-center text-[10px] text-foreground/65">
              {kind === "panel"
                ? "Charged after a successful image."
                : kind === "storyboard"
                  ? `Charged once after all ${panelCount} images succeed; one 2★ reader unlock opens the full sequence.`
                  : "Charged when rendering starts; refunded if rendering fails."}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
