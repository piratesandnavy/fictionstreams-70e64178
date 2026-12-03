import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { CREATE_DRAFT_KEY as DRAFT_KEY, clearPublishedDraft } from "@/lib/create-draft";
import { CoverUploadButton } from "@/components/fs/CoverUploadButton";
import { cn } from "@/lib/utils";
import { type StoryTag } from "@/lib/mock-stories";
import { useFsUi } from "@/components/fs/FsUiContext";
import { Sparkles, Loader2, Check, X, AtSign, Link2, Lock, Plus, Star } from "lucide-react";
import { BackButton } from "@/components/fs/BackButton";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { createStoryFn } from "@/lib/story.functions";
import { DesktopShell, RailSection } from "@/components/fs/DesktopShell";
import { PublishCelebrationOverlay } from "@/components/fs/intro/FirstPublishOverlay";
import { inviteCollaboratorsFn, type CollabRole } from "@/lib/collaborators.functions";
import { streamImage } from "@/lib/streamImage";
import { friendlyAiError } from "@/lib/ai-errors";
import { uploadGeneratedCover } from "@/lib/cover.functions";
import { optimizeForUpload } from "@/lib/cover-image";
import { toast } from "sonner";
import { DictateButton } from "@/components/fs/DictateButton";
import { generateCliffhangersFn } from "@/lib/cliffhangers.functions";
import { appendCliffhanger, DROP_LIMIT, EXTRA_CLIFFHANGERS_COST } from "@/lib/cliffhangers";
import { extractCastFn } from "@/lib/cast.functions";
import { normalizeCast, titleCaseWords, CAST_MAX, type CastMember } from "@/lib/cast";
import { SoftDissolve } from "@/components/fs/SoftDissolve";
import { spendCoverRedesignFn } from "@/lib/wallet.functions";
import { useWallet } from "@/lib/use-wallet";
import { Button } from "@/components/ui/button";
import { STORY_CADENCES as CADENCE, DEFAULT_CADENCE } from "@/lib/story-cadence";
import {
  COVER_REDESIGN_COST,
  coverGenerationKind,
  isJacketComplete,
  type CoverGenerationKind,
} from "@/lib/cover-generation";

export const Route = createFileRoute("/create")({
  head: () => ({
    meta: [
      { title: "start a story — fictionstreams" },
      { name: "description", content: "open a new collaborative story. write the first drop. set the cadence." },
      { property: "og:title", content: "start a story — fictionstreams" },
      { property: "og:description", content: "open a new collaborative story. write the first drop. set the cadence." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CreateStoryRoute,
});

const DEFAULT_GRADIENT = "from-stone-300/50 via-neutral-200/40 to-zinc-200/40";

const ALL_TAGS: { id: StoryTag; label: string }[] = [
  { id: "noir", label: "noir" },
  { id: "mystery", label: "mystery" },
  { id: "thriller", label: "thriller" },
  { id: "horror", label: "horror" },
  { id: "sci-fi", label: "sci-fi" },
  { id: "fantasy", label: "fantasy" },
  { id: "romance", label: "romance" },
  { id: "comedy", label: "comedy" },
  { id: "drama", label: "drama" },
  { id: "literary", label: "literary" },
  { id: "historical", label: "historical" },
  { id: "adventure", label: "adventure" },
  { id: "young-adult", label: "young-adult" },
  { id: "memoir", label: "memoir" },
  { id: "poetry", label: "poetry" },
];

const STYLE_PILLS: { id: string; label: string }[] = [
  { id: "manga", label: "manga" },
  { id: "marvel", label: "marvel" },
  { id: "anime", label: "anime" },
  { id: "noir", label: "noir" },
  { id: "watercolor", label: "watercolor" },
  { id: "photoreal", label: "photoreal" },
  { id: "pixel", label: "pixel" },
  { id: "storybook", label: "storybook" },
];

function CreateStoryRoute() {
  const navigate = useNavigate();
  const { user, openSignIn, addNotification } = useFsUi();
  const qc = useQueryClient();
  const { balance, isLoading: walletLoading } = useWallet();
  const create = useServerFn(createStoryFn);
  const uploadCover = useServerFn(uploadGeneratedCover);
  const spendCoverRedesign = useServerFn(spendCoverRedesignFn);
  const createMut = useMutation({
    mutationFn: (input: {
      title: string;
      tagline: string;
      synopsis?: string;
      gradient: string;
      coverUrl?: string;
      openingBeat: string;
      tags: StoryTag[];
      cadenceHours: number;
      cast: CastMember[];
    }) => create({ data: input }),
  });

  const [step, setStep] = useState(0);
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [tags, setTags] = useState<StoryTag[]>([]);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [openingBeat, setOpeningBeat] = useState("");
  const [cadenceId, setCadenceId] = useState<string>(DEFAULT_CADENCE.id);
  const [firstPublishStoryId, setFirstPublishStoryId] = useState<string | null>(null);
  const [publishedStory, setPublishedStory] = useState<{
    title: string;
    coverUrl: string | null;
    openingBeat: string;
    cadenceLabel: string;
    handle: string | undefined;
  } | null>(null);

  // co-authors — invites sent at publish time via inviteCollaboratorsFn
  type PendingInvite = { id: string; kind: "handle" | "link"; value: string; role: CollabRole };
  const [coInvites, setCoInvites] = useState<PendingInvite[]>([]);
  const [coDraft, setCoDraft] = useState("");
  const [publishedLinks, setPublishedLinks] = useState<{ token: string; role: CollabRole; label: string }[]>([]);
  const [coRole, setCoRole] = useState<CollabRole>("co_author");
  const sendInvites = useServerFn(inviteCollaboratorsFn);

  // cover-generation state
  const [coverPreview, setCoverPreview] = useState<{ dataUrl: string; isFinal: boolean } | null>(null);
  const [coverGenerating, setCoverGenerating] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [coverSaving, setCoverSaving] = useState(false);
  const [coverPrompt, setCoverPrompt] = useState("");
  const [coverStyle, setCoverStyle] = useState<string | null>(null);
  const [hasGeneratedCover, setHasGeneratedCover] = useState(false);
  const coverGeneratingRef = useRef(false);
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const slideCls = dir === "fwd" ? "slide-in-from-right-4" : "slide-in-from-left-4";
  const [cast, setCast] = useState<CastMember[]>([]);
  const [castFor, setCastFor] = useState<string | null>(null);
  const [castLoading, setCastLoading] = useState(false);
  const extractCast = useServerFn(extractCastFn);
  const runCastExtraction = async () => {
    const text = openingBeat.trim();
    if (!user || !text || castFor === text || castLoading) return;
    setCastLoading(true);
    try {
      const res = await extractCast({ data: { title: title.trim(), tagline: tagline.trim(), text } });
      if (!res.error) {
        setCastFor(text);
        // keep anything the creator edited/added that the new pass didn't find
        setCast((prev) => normalizeCast([...res.cast, ...prev.filter((p) => text.toLowerCase().includes(p.name.toLowerCase()))]));
      }
    } catch { /* silent: cast is optional */ } finally {
      setCastLoading(false);
    }
  };
  const goStep = (n: number) => {
    setDir(n < step ? "back" : "fwd");
    setStep(n);
    if (step === 0 && n === 1) void runCastExtraction();
  };

  // draft persistence (local device)
  const [draftLoaded, setDraftLoaded] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (typeof d.title === "string") setTitle(d.title);
        if (typeof d.tagline === "string") setTagline(d.tagline);
        if (Array.isArray(d.tags)) setTags(d.tags);
        if (typeof d.openingBeat === "string") setOpeningBeat(d.openingBeat);
        if (typeof d.cadenceId === "string") setCadenceId(d.cadenceId);
        if (typeof d.coverUrl === "string") setCoverUrl(d.coverUrl);
        if (Array.isArray(d.coInvites)) setCoInvites(d.coInvites);
        if (Array.isArray(d.cast)) setCast(normalizeCast(d.cast));
        if (typeof d.castFor === "string") setCastFor(d.castFor);
        if (typeof d.step === "number") setStep(Math.min(2, Math.max(0, d.step)));
      }
    } catch {
      /* ignore */
    }
    setDraftLoaded(true);
  }, []);
  useEffect(() => {
    if (!draftLoaded) return;
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ title, tagline, tags, openingBeat, cadenceId, coverUrl, coInvites, step, cast, castFor }),
      );
    } catch {
      /* ignore */
    }
  }, [draftLoaded, title, tagline, tags, openingBeat, cadenceId, coverUrl, coInvites, step, cast, castFor]);

  const resetCreateState = () => {
    // Suspend persistence until this creation session unmounts. The celebration
    // can briefly dismiss before navigation, but must never recreate the draft.
    setDraftLoaded(false);
    setTitle("");
    setTagline("");
    setTags([]);
    setOpeningBeat("");
    setCadenceId(DEFAULT_CADENCE.id);
    setCoverUrl(null);
    setCoverPreview(null);
    setCoverPrompt("");
    setCoverStyle(null);
    setCoverError(null);
    setCoverGenerating(false);
    setCoverSaving(false);
    setHasGeneratedCover(false);
    coverGeneratingRef.current = false;
    setCoInvites([]);
    setCoDraft("");
    setCoRole("co_author");
    setPublishedLinks([]);
    setCast([]);
    setCastFor(null);
    setCastLoading(false);
    setStep(0);
    setDir("fwd");
  };

  const cadence = CADENCE.find((c) => c.id === cadenceId) ?? DEFAULT_CADENCE;
  const beatLen = openingBeat.length;
  const titleOk = title.trim().length >= 3 && tagline.trim().length >= 8;
  const beatOk = beatLen >= 10 && beatLen <= 280;
  const tagsOk = tags.length >= 1;
  const step0Ok = titleOk && tagsOk && beatOk;
  const missingHint = (() => {
    const m: string[] = [];
    if (title.trim().length < 3) m.push("title 3+ chars");
    if (tagline.trim().length < 8) m.push("tagline 8+ chars");
    if (!tagsOk) m.push("pick a genre");
    if (beatLen < 10) m.push("opening drop 10+ chars");
    return m.length ? `still needed: ${m.join(" · ")}` : "";
  })();

  const STEPS = ["write", "cover", "launch"];

  const toggleTag = (t: StoryTag) =>
    setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t].slice(0, 3)));

  const generateCover = useCallback(async (kind: CoverGenerationKind) => {
    if (coverGeneratingRef.current) return;
    if (kind === "redesign") {
      if (!user) {
        openSignIn();
        return;
      }
      if (walletLoading) return;
      if (balance < COVER_REDESIGN_COST) {
        toast.error(`a redesign costs ${COVER_REDESIGN_COST} coins. your balance is ${balance}.`);
        return;
      }
    }

    coverGeneratingRef.current = true;
    setCoverGenerating(true);
    setCoverPreview(null);
    setCoverError(null);
    try {
      await streamImage(
        "/api/generate-cover",
        { title, tagline, openingBeat, description: coverPrompt.trim(), tags, style: coverStyle ?? undefined },
        (frame) => setCoverPreview(frame),
      );
      // Charge only after a redesign was generated successfully. Failed image
      // requests never consume coins, and the first cover is always free.
      if (kind === "redesign") {
        await spendCoverRedesign();
        qc.invalidateQueries({ queryKey: ["wallet"] });
        toast.success(`cover redesigned · ${COVER_REDESIGN_COST} coins`);
      }
      setHasGeneratedCover(true);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "generation failed";
      setCoverPreview(null);
      setCoverError(friendlyAiError(msg).message);
    } finally {
      coverGeneratingRef.current = false;
      setCoverGenerating(false);
    }
  }, [balance, coverPrompt, coverStyle, openSignIn, openingBeat, qc, spendCoverRedesign, tags, tagline, title, user, walletLoading]);

  const useThisCover = async () => {
    if (!coverPreview?.isFinal || coverSaving) return;
    setCoverSaving(true);
    try {
      const optimized = await optimizeForUpload(coverPreview.dataUrl);
      const { url } = await uploadCover({
        data: { b64: optimized.b64, contentType: optimized.contentType },
      });
      setCoverUrl(url);
      goStep(2);
    } catch (e) {
      toast.error(e instanceof Error ? e.message.toLowerCase() : "could not save cover");
    } finally {
      setCoverSaving(false);
    }
  };

  const addInviteFromDraft = () => {
    const raw = coDraft.trim().toLowerCase();
    if (!raw) return;
    const value = raw.startsWith("@") ? raw : `@${raw}`;
    if (!/^@[a-z0-9_-]{2,32}$/.test(value)) {
      toast.error("handles look like @name (2–32 chars, letters/numbers/_/-).");
      return;
    }
    if (coInvites.some((i) => i.kind === "handle" && i.value === value)) return;
    setCoInvites((prev) => [...prev, { id: `t-${Date.now()}`, kind: "handle" as const, value, role: coRole }].slice(0, 10));
    setCoDraft("");
  };

  const addLinkInvite = () => {
    if (coInvites.length >= 10) return;
    setCoInvites((prev) => [
      ...prev,
      { id: `l-${Date.now()}`, kind: "link" as const, value: "shareable invite link", role: coRole },
    ]);
  };

  const removeInvite = (id: string) => setCoInvites((prev) => prev.filter((i) => i.id !== id));
  const setInviteRole = (id: string, role: CollabRole) =>
    setCoInvites((prev) => prev.map((i) => (i.id === id ? { ...i, role } : i)));

  const launch = () => {
    if (!user) {
      openSignIn();
      return;
    }
    if (!user.handle || user.handle === "@you") {
      toast.error("pick a handle before opening a story.");
      openSignIn();
      return;
    }
    createMut.mutate(
      {
        title: title.trim(),
        tagline: tagline.trim(),
        synopsis: tagline.trim(),
        gradient: DEFAULT_GRADIENT,
        coverUrl: coverUrl ?? undefined,
        openingBeat: openingBeat.trim(),
        tags,
        cadenceHours: cadence.hours,
        cast,
      },
      {
        onSuccess: async (res) => {
          // Keep celebration data separate from the now-empty creation form.
          setPublishedStory({
            title: title.trim(),
            coverUrl,
            openingBeat: openingBeat.trim(),
            cadenceLabel: cadence.label,
            handle: user?.handle,
          });
          clearPublishedDraft({ removeItem: (key) => localStorage.removeItem(key) }, resetCreateState);
          setFirstPublishStoryId(res.id);
          qc.invalidateQueries({ queryKey: ["stories"] });
          addNotification({
            type: "round_settled",
            storyId: res.id,
            text: `you opened a new story: *${title.trim()}*.`,
          });
          // Fire collaborator invitations.
          if (coInvites.length) {
            try {
              const sent = await sendInvites({
                data: {
                  storyId: res.id,
                  invites: coInvites.map((i) => ({
                    handle: i.kind === "handle" ? i.value : undefined,
                    role: i.role,
                  })),
                },
              });
              const ok = sent.invites.filter((r) => r.status === "pending");
              setPublishedLinks(
                ok.map((r) => ({ token: r.token, role: r.role, label: r.handle ?? "anyone with the link" })),
              );
              const handles = ok.filter((r) => r.handle).length;
              if (handles) toast.success(`${handles} invitation${handles > 1 ? "s" : ""} sent in the app`);
            } catch (e) {
              toast.error(e instanceof Error ? e.message : "could not send invitations");
            }
          }
        },
        onError: (e: Error) => toast.error(e.message),
      },
    );
  };

  const stepDone = (i: number) => {
    if (i === 0) return step0Ok && step > 0;
    if (i === 1) return !!coverUrl;
    return false;
  };

  const railLeft = (
    <RailSection label="steps">
      <ol className="space-y-1">
        {STEPS.map((label, i) => {
          const state = stepDone(i) ? "done" : i === step ? "active" : i < step ? "done" : "todo";
          return (
            <li key={label}>
              <button
                onClick={() => i <= step && goStep(i)}
                disabled={i > step}
                className={cn(
                  "w-full text-left flex items-center gap-2.5 px-2 py-2 rounded-md text-[12px] lowercase transition-colors",
                  state === "active" && "bg-foreground/[0.04] text-foreground",
                  state === "done" && "text-foreground/70 hover:bg-foreground/[0.03]",
                  state === "todo" && "text-foreground/60 cursor-not-allowed",
                )}
              >
                <span
                  className={cn(
                    "size-5 rounded-full inline-flex items-center justify-center text-[10px] tabular-nums",
                    state === "active" && "bg-foreground text-background",
                    state === "done" && "bg-foreground/70 text-background",
                    state === "todo" && "bg-foreground/10",
                  )}
                >
                  {i + 1}
                </span>
                {label}
              </button>
            </li>
          );
        })}
      </ol>
    </RailSection>
  );

  const railRight = (
    <div>
      <RailSection label="live preview">
        <div
          className={cn(
            "aspect-[4/5] w-full rounded-xl bg-gradient-to-br relative overflow-hidden ring-1 ring-foreground/5",
            DEFAULT_GRADIENT,
          )}
        >
          {coverUrl && (
            <img src={coverUrl} alt="" className="absolute inset-0 size-full object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-foreground/10 to-transparent" />
          <div className="absolute bottom-3 left-3 right-3">
            <div className="font-serif text-base text-background line-clamp-2 leading-tight">
              {title.trim() || "untitled story"}
            </div>
            <div className="text-[10px] text-background/80 mt-1 line-clamp-2">
              {tagline.trim() || "a line that pulls a reader in."}
            </div>
          </div>
        </div>
      </RailSection>
      <RailSection label="summary">
        <ul className="space-y-1.5 text-[11px] lowercase text-foreground/65">
          <li className="flex justify-between gap-2">
            <span>title</span>
            <span className="truncate text-foreground/85">{title.trim() || "—"}</span>
          </li>
          <li className="flex justify-between gap-2">
            <span>genre</span>
            <span className="truncate text-foreground/85">{tags.join(", ") || "—"}</span>
          </li>
          <li className="flex justify-between gap-2">
            <span>cadence</span>
            <span className="truncate text-foreground/85">{cadence.label}</span>
          </li>
          <li className="flex justify-between gap-2">
            <span>opening drop</span>
            <span className="tabular-nums text-foreground/85">{beatLen}/280</span>
          </li>
        </ul>
      </RailSection>
    </div>
  );

  if (firstPublishStoryId && publishedStory) {
    return (
        <PublishCelebrationOverlay
          newStoryId={firstPublishStoryId}
          inviteLinks={publishedLinks}
          story={publishedStory}
          onDismiss={() => setFirstPublishStoryId(null)}
        />
    );
  }

  return (
    <SoftDissolve className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 bg-background/85 backdrop-blur-sm">
        <div className="max-w-[520px] mx-auto px-6 py-3 flex items-center gap-3 lg:max-w-[1280px]">
          <BackButton fallback={{ to: "/" }} label="back to discovery" />
          <ol className="flex-1 flex items-center justify-center gap-4 sm:gap-6">
            {STEPS.map((label, i) => (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => i <= step && goStep(i)}
                  disabled={i > step}
                  aria-current={i === step ? "step" : undefined}
                  className={cn(
                    "text-[10px] tracking-widest uppercase transition-colors pb-1 border-b",
                    i === step
                      ? "text-foreground border-foreground"
                      : i < step
                        ? "text-foreground/60 border-transparent hover:text-foreground"
                        : "text-foreground/30 border-transparent cursor-not-allowed",
                  )}
                >
                  {label}
                </button>
              </li>
            ))}
          </ol>
          <span className="text-[10px] text-foreground/60 lowercase tabular-nums">
            {step + 1}/{STEPS.length}
          </span>
        </div>
      </header>

      <DesktopShell railTopClassName="top-14" left={railLeft} right={railRight} center={
      <main className="max-w-[520px] mx-auto px-6 pt-2 pb-28">
        {step === 0 && !user && (
          <div className="mb-4 p-3 rounded-xl bg-foreground/[0.04] text-[11px] text-foreground/70 lowercase flex items-center justify-between gap-3">
            <span>drafting as a guest. your draft is saved on this device — sign in to launch.</span>
            <button
              onClick={openSignIn}
              className="shrink-0 px-3 py-1 rounded-full bg-foreground text-background text-[11px]"
            >
              sign in
            </button>
          </div>
        )}

        {step === 0 && (
          <PitchStep
            title={title}
            setTitle={setTitle}
            openingBeat={openingBeat}
            setOpeningBeat={setOpeningBeat}
            beatLen={beatLen}
            tagline={tagline}
            setTagline={setTagline}
            tags={tags}
            toggleTag={toggleTag}
            cast={cast}
            slideCls={slideCls}
          />
        )}

        {step === 1 && (
          <div className={cn("space-y-4 animate-in fade-in duration-300 flex flex-col items-center pt-1", slideCls)}>
            <div className="w-full max-w-[360px] space-y-3">
              <CastChips cast={cast} setCast={setCast} loading={castLoading} />
              <div className="space-y-1.5">
                <label className="text-[10px] tracking-widest uppercase text-foreground/65">
                  style
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {STYLE_PILLS.map((s) => {
                    const on = coverStyle === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setCoverStyle(on ? null : s.id)}
                        disabled={coverGenerating}
                        className={cn(
                          "px-3 py-1 rounded-full text-[11px] lowercase ring-1 transition-colors disabled:opacity-50",
                          on
                            ? "bg-foreground text-background ring-foreground"
                            : "ring-foreground/20 text-foreground/75 hover:ring-foreground/30 hover:text-foreground",
                        )}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] tracking-widest uppercase text-foreground/65">
                  art direction · optional
                </label>
                <textarea
                  value={coverPrompt}
                  onChange={(e) => setCoverPrompt(e.target.value.slice(0, 200))}
                  placeholder="e.g. rainy neon alley, lone swordsman, moody"
                  rows={2}
                  disabled={coverGenerating}
                  className="w-full bg-transparent outline-none text-[13px] lowercase placeholder:text-foreground/65 border-b border-foreground/10 focus:border-foreground/40 transition-colors py-1.5 resize-none disabled:opacity-50"
                />
                <p className="text-[10px] text-foreground/60 lowercase">
                  the title will be drawn into the artwork
                  {tags.length ? ` · genre: ${tags.join(", ")}` : ""}.
                </p>
              </div>
            </div>

            {!coverPreview && !coverGenerating && !coverError && !coverUrl && (
              <div className="inline-flex items-center gap-1.5 text-[11px] lowercase text-foreground/70">
                <Sparkles className="size-3.5" />
                your first cover generates automatically · free
              </div>
            )}

            {(coverPreview || coverGenerating) && (
              <div className="w-full max-w-[260px] flex flex-col items-center gap-2">
                <div
                  className={cn(
                    "relative w-full aspect-[3/4] rounded-2xl overflow-hidden bg-gradient-to-br ring-1 ring-foreground/20",
                    DEFAULT_GRADIENT,
                  )}
                >
                  {coverPreview && (
                    <img
                      src={coverPreview.dataUrl}
                      alt="cover preview"
                      className={cn(
                        "absolute inset-0 size-full object-cover transition-[filter] duration-500",
                        coverPreview.isFinal ? "blur-0" : "blur-2xl scale-105",
                      )}
                    />
                  )}
                  {coverGenerating && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-background/80 backdrop-blur-sm text-[11px] text-foreground/70 lowercase">
                        <Loader2 className="size-3 animate-spin" />
                        drawing your cover…
                      </div>
                    </div>
                  )}
                </div>
                {tagline.trim() && (
                  <p className="text-[11px] text-foreground/75 italic text-center leading-snug px-2">
                    {tagline.trim()}
                  </p>
                )}
              </div>
            )}

            {coverPreview?.isFinal && !coverGenerating && (
              <div className="flex flex-col items-center gap-1.5">
                <button
                  onClick={() => generateCover("redesign")}
                  disabled={walletLoading}
                  className="w-auto max-w-full px-5 py-3 rounded-full bg-foreground text-background text-[12px] font-medium tracking-wide uppercase inline-flex items-center justify-center gap-2 text-center leading-snug shadow-md hover:opacity-90 transition-opacity disabled:opacity-40"
                >
                  <Sparkles className="size-4" />
                  {walletLoading ? "checking coins…" : `redesign the cover · ${COVER_REDESIGN_COST} coins`}
                </button>
                {user && !walletLoading && (
                  <span className="text-[10px] lowercase text-foreground/60">balance · {balance} coins</span>
                )}
              </div>
            )}

            {coverUrl && !coverPreview && !coverGenerating && (
              <div className="flex flex-col items-center gap-2">
                <img
                  src={coverUrl}
                  alt="saved cover"
                  className="w-full max-w-[200px] aspect-[3/4] object-cover rounded-xl ring-1 ring-foreground/20"
                />
                {tagline.trim() && (
                  <p className="text-[11px] text-foreground/75 italic text-center leading-snug px-2 max-w-[220px]">
                    {tagline.trim()}
                  </p>
                )}
                <button
                  onClick={() => generateCover("redesign")}
                  disabled={walletLoading}
                  className="w-auto max-w-full px-5 py-3 rounded-full bg-foreground text-background text-[12px] font-medium tracking-wide uppercase inline-flex items-center justify-center gap-2 text-center leading-snug shadow-md hover:opacity-90 transition-opacity disabled:opacity-40"
                >
                  <Sparkles className="size-4" />
                  {walletLoading ? "checking coins…" : `redesign the cover · ${COVER_REDESIGN_COST} coins`}
                </button>
              </div>
            )}

            {!coverPreview && !coverUrl && !coverGenerating && !coverError && (
              <div className="w-full flex flex-col items-center gap-1.5 pt-2">
                <button
                  onClick={() => generateCover(coverGenerationKind(hasGeneratedCover))}
                  disabled={walletLoading}
                  className="w-auto max-w-full px-5 py-3 rounded-full bg-foreground text-background text-[12px] font-medium tracking-wide uppercase inline-flex items-center justify-center gap-2 text-center leading-snug shadow-md hover:opacity-90 transition-opacity disabled:opacity-40"
                >
                  <Sparkles className="size-4" />
                  {hasGeneratedCover ? `design the cover · ${COVER_REDESIGN_COST} coins` : "design the cover"}
                </button>
                {!hasGeneratedCover && <span className="text-[10px] lowercase text-foreground/60">your first cover is free</span>}
                <CoverUploadButton onUploaded={(url) => setCoverUrl(url)} />
              </div>
            )}

            {!coverGenerating && coverError && (
              <div className="flex flex-col items-center gap-2">
                <p role="status" className="max-w-[320px] text-center text-[13px] leading-relaxed lowercase text-foreground/80 rounded-xl bg-foreground/[0.04] px-4 py-3">{coverError}</p>
                <CoverUploadButton onUploaded={(url) => { setCoverUrl(url); setCoverError(null); }} />
                <button
                  onClick={() => generateCover(coverGenerationKind(hasGeneratedCover || !!coverUrl))}
                  disabled={walletLoading}
                  className="px-4 py-2 rounded-full bg-foreground text-background text-[12px] lowercase inline-flex items-center gap-1.5 disabled:opacity-40"
                >
                  <Sparkles className="size-3.5" />
                  {hasGeneratedCover || coverUrl ? `try redesign again · ${COVER_REDESIGN_COST} coins` : "try free cover again"}
                </button>
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className={cn("space-y-5 animate-in fade-in duration-300", slideCls)}>
            <Field label="round cadence" hint="how often does a new drop become canon?">
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Round cadence">
                {CADENCE.map((c) => {
                  const on = c.id === cadenceId;
                  return (
                    <Button variant="ghost" aria-pressed={on}
                      key={c.id}
                      onClick={() => setCadenceId(c.id)}
                      className={cn(
                        "h-auto w-full flex-col items-start whitespace-normal text-left p-3 rounded-lg ring-1 transition-all",
                        on
                          ? "ring-foreground/40 bg-foreground/[0.04]"
                          : "ring-foreground/20 hover:ring-foreground/30",
                      )}
                    >
                      <div className="font-serif text-base lowercase flex items-center gap-2">
                        {c.label}
                      </div>
                      <span className="text-[10px] uppercase text-muted-foreground">{c.express ? "express drama" : c.id === "daily" ? "recommended" : "long-form"}</span>
                    </Button>
                  );
                })}
              </div>
            </Field>

            <Field label="co-authors" hint="invite by @handle, or make a link to share anywhere.">
              <div className="space-y-2">
                {coInvites.length > 0 && (
                  <ul className="space-y-1.5">
                    {coInvites.map((inv) => (
                      <li
                        key={inv.id}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-foreground/[0.04] text-[12px] lowercase"
                      >
                        {inv.kind === "handle" ? (
                          <AtSign className="size-3 text-foreground/65 shrink-0" />
                        ) : (
                          <Link2 className="size-3 text-foreground/65 shrink-0" />
                        )}
                        <span className="truncate flex-1 text-foreground/85">{inv.value}</span>
                        <select
                          value={inv.role}
                          onChange={(e) => setInviteRole(inv.id, e.target.value as CollabRole)}
                          className="bg-transparent text-[11px] text-foreground/65 outline-none cursor-pointer"
                        >
                          <option value="co_author">co-author</option>
                          <option value="editor">editor</option>
                          <option value="viewer">viewer</option>
                        </select>
                        <button
                          onClick={() => removeInvite(inv.id)}
                          className="text-foreground/60 hover:text-foreground transition-colors"
                          aria-label={`remove ${inv.value}`}
                        >
                          <X className="size-3" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="p-2.5 rounded-xl ring-1 ring-foreground/20 bg-foreground/[0.02] space-y-2">
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] lowercase text-foreground/75">invite as</span>
                    <select
                      value={coRole}
                      onChange={(e) => setCoRole(e.target.value as CollabRole)}
                      className="bg-transparent text-[11px] text-foreground/85 outline-none cursor-pointer"
                    >
                      <option value="co_author">co-author</option>
                      <option value="editor">editor</option>
                      <option value="viewer">viewer</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      value={coDraft}
                      onChange={(e) => setCoDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addInviteFromDraft();
                        }
                      }}
                      disabled={coInvites.length >= 10}
                      placeholder={
                        coInvites.length >= 10
                          ? "max 10 invites"
                          : "@handle"
                      }
                      className="flex-1 bg-transparent outline-none text-[13px] lowercase placeholder:text-foreground/65 disabled:cursor-not-allowed"
                    />
                    <button
                      onClick={addInviteFromDraft}
                      disabled={!coDraft.trim() || coInvites.length >= 10}
                      className="px-2.5 py-1 rounded-full bg-foreground text-background text-[11px] lowercase disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      add
                    </button>
                  </div>
                  <p className="text-[10px] text-foreground/65 lowercase">
                    @handles get an in-app invite when the story opens.
                  </p>
                  <button
                    onClick={addLinkInvite}
                    disabled={coInvites.length >= 10}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full ring-1 ring-foreground/15 text-[11px] lowercase text-foreground/75 hover:text-foreground hover:ring-foreground/40 transition-colors disabled:opacity-30"
                  >
                    <Link2 className="size-3" /> add a shareable invite link
                  </button>
                  <p className="text-[10px] text-foreground/65 lowercase">
                    not on fiction streams yet? you'll get a link to send by whatsapp, discord or text once the story opens.
                  </p>
                  <ul className="text-[10px] text-foreground/65 lowercase space-y-0.5 pt-1 border-t border-foreground/5">
                    <li><span className="text-foreground/70">co-author</span> — writes canon drops and settles rounds with you.</li>
                    <li><span className="text-foreground/70">editor</span> — edits and pins drops, doesn't settle rounds.</li>
                    <li><span className="text-foreground/70">viewer</span> — early read access, can propose like anyone.</li>
                  </ul>
                </div>
              </div>
            </Field>

            <div className="p-4 rounded-2xl ring-1 ring-foreground/20 bg-foreground/[0.02]">
              <div className="text-[10px] tracking-widest uppercase text-foreground/60 mb-2">
                ready to open
              </div>
              <div className="flex gap-3">
                <div
                  className={cn(
                    "shrink-0 w-12 h-16 rounded-md overflow-hidden ring-1 ring-foreground/20 bg-gradient-to-br relative",
                    DEFAULT_GRADIENT,
                  )}
                >
                  {coverUrl && (
                    <img
                      src={coverUrl}
                      alt=""
                      className="absolute inset-0 size-full object-cover"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-serif text-lg lowercase truncate">
                    {title.trim()}
                  </div>
                  <p className="text-[11px] text-foreground/75 lowercase leading-snug mt-1">
                    first round closes in {cadence.label.split("·")[1].trim()}. you're the author —
                    you can settle rounds and pin a season at any time.
                  </p>
                </div>
              </div>
            </div>

            {!user && (
              <div className="p-3 rounded-xl bg-foreground/[0.04] text-[11px] text-foreground/70 lowercase">
                you need a handle before launch. we'll prompt for one.
              </div>
            )}
          </div>
        )}
      </main>
      } />

      {/* sticky bottom action bar */}
      <div className="fixed bottom-0 inset-x-0 bg-background/95 backdrop-blur-sm border-t border-foreground/5 z-30">
        {step === 0 && !step0Ok && missingHint && isJacketComplete(title, tagline, tags.length) && (
          <p className="max-w-[520px] mx-auto px-6 pt-2 -mb-2 text-[10px] text-foreground/65 lowercase text-right">
            {missingHint}
          </p>
        )}
        {step === 0 && !isJacketComplete(title, tagline, tags.length) ? (
        <div className="max-w-[520px] mx-auto px-6 pt-4 pb-[max(env(safe-area-inset-bottom),16px)] flex items-center justify-center">
          <span
            aria-disabled="true"
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[12px] lowercase text-foreground/65 ring-1 ring-foreground/20 bg-foreground/[0.03] cursor-not-allowed select-none animate-in fade-in duration-300"
          >
            <Lock className="size-3.5" aria-hidden="true" />
            complete the jacket to unlock the opening drop
          </span>
        </div>
        ) : (
        <div className="max-w-[520px] mx-auto px-6 pt-4 pb-[max(env(safe-area-inset-bottom),16px)] flex items-center justify-between gap-3 animate-in fade-in duration-300">
          <button
            onClick={() => (step === 0 ? navigate({ to: "/" }) : goStep(step - 1))}
            className="text-[12px] text-foreground/75 hover:text-foreground lowercase"
          >
            {step === 0 ? "cancel" : step === 1 ? "← back to write" : "← back"}
          </button>

          {step === 0 ? (
            <button
              onClick={() => step0Ok && goStep(1)}
              disabled={!step0Ok}
              className={cn(
                "px-5 py-2.5 rounded-full text-[12px] lowercase font-medium transition-all inline-flex items-center gap-1.5",
                step0Ok
                  ? "bg-foreground text-background hover:opacity-90"
                  : "bg-foreground/10 text-foreground/30 cursor-not-allowed",
              )}
            >
              next: cover →
            </button>
          ) : step === 1 ? (
            coverPreview?.isFinal && !coverGenerating ? (
              <button
                onClick={useThisCover}
                disabled={coverSaving}
                className="px-5 py-2.5 rounded-full bg-foreground text-background text-[12px] lowercase font-medium inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {coverSaving ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Check className="size-3.5" />
                )}
                use this cover
              </button>
            ) : coverUrl ? (
              <button
                onClick={() => goStep(2)}
                className="px-5 py-2.5 rounded-full bg-foreground text-background text-[12px] lowercase font-medium inline-flex items-center gap-1.5"
              >
                continue
              </button>
            ) : (
              <button
                onClick={() => goStep(2)}
                disabled={coverGenerating}
                className="px-5 py-2.5 rounded-full bg-foreground/[0.06] text-foreground/70 hover:text-foreground text-[12px] lowercase font-medium disabled:opacity-40"
              >
                skip cover →
              </button>
            )
          ) : (
            <button
              onClick={launch}
              disabled={createMut.isPending}
              className={cn(
                "px-5 py-2.5 rounded-full text-[12px] lowercase font-medium transition-opacity inline-flex items-center gap-1.5",
                createMut.isPending
                  ? "bg-foreground/60 text-background cursor-wait"
                  : "bg-foreground text-background hover:opacity-90",
              )}
            >
              <Sparkles className="size-3.5" />
              {createMut.isPending ? "opening season one…" : "open season one"}
            </button>
          )}
        </div>
        )}
      </div>
    </SoftDissolve>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <label className="text-[10px] tracking-widest uppercase text-foreground/65">{label}</label>
        {hint && <span className="text-[10px] text-foreground/60 lowercase">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

const TOP_GENRES: StoryTag[] = ["literary", "romance", "sci-fi"];

function PitchStep({
  title,
  setTitle,
  openingBeat,
  setOpeningBeat,
  beatLen,
  tagline,
  setTagline,
  tags,
  toggleTag,
  slideCls,
  cast,
}: {
  cast: CastMember[];
  title: string;
  setTitle: (v: string) => void;
  openingBeat: string;
  setOpeningBeat: (v: string) => void;
  beatLen: number;
  tagline: string;
  setTagline: (v: string) => void;
  tags: StoryTag[];
  toggleTag: (t: StoryTag) => void;
  slideCls: string;
}) {
  const [expanded, setExpanded] = useState(true);
  const visibleIds = new Set<StoryTag>([...TOP_GENRES, ...tags]);
  const collapsedTags = ALL_TAGS.filter((t) => visibleIds.has(t.id));
  const shownTags = expanded ? ALL_TAGS : collapsedTags;
  const hiddenCount = ALL_TAGS.length - collapsedTags.length;

  const jacketComplete = isJacketComplete(title, tagline, tags.length);

  return (
    <div className={cn("space-y-5 pt-4 animate-in fade-in duration-300", slideCls)}>
      <Field label="front cover title">
        <textarea
          value={title}
          onChange={(e) =>
            setTitle(titleCaseWords(e.target.value.replace(/\s*\n\s*/g, " ")).slice(0, 60))
          }
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              (e.target as HTMLTextAreaElement).blur();
            }
          }}
          placeholder="Your Story Title. 3+ characters."
          maxLength={60}
          rows={1}
          ref={(el) => {
            if (el) {
              el.style.height = "auto";
              el.style.height = `${el.scrollHeight}px`;
            }
          }}
          className="w-full bg-transparent outline-none text-[2.25rem] leading-tight font-serif placeholder:text-foreground/65 border-b border-foreground/10 focus:border-foreground/40 transition-colors py-2 resize-none overflow-hidden"
        />
      </Field>

      <Field label="back cover tagline">
        <div className="relative">
          <textarea
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="one sentence. the line that makes a reader click."
            rows={2}
            maxLength={140}
            className="w-full bg-transparent outline-none text-2xl font-serif placeholder:text-foreground/65 border-b border-foreground/10 focus:border-foreground/40 transition-colors py-2 pr-10 resize-none leading-snug"
          />
          <DictateButton
            className="absolute bottom-2 right-0"
            value={tagline}
            onChange={setTagline}
            maxLength={140}
          />
        </div>
        <div className="text-[10px] text-foreground/60 tabular-nums text-right">
          {tagline.length}/140
        </div>
      </Field>

      <Field label="genre · pick up to 3">
        <div className="flex flex-wrap gap-1.5 pt-1">
          {shownTags.map((t) => {
            const on = tags.includes(t.id);
            return (
              <button
                key={t.id}
                onClick={() => toggleTag(t.id)}
                className={cn(
                  "whitespace-nowrap px-3 py-1 rounded-full text-[11px] lowercase ring-1 transition-colors",
                  on
                    ? "bg-foreground text-background ring-foreground"
                    : "ring-foreground/20 text-foreground/75 hover:ring-foreground/30 hover:text-foreground",
                )}
              >
                {t.label}
              </button>
            );
          })}
          {hiddenCount > 0 && (
            <button
              onClick={() => setExpanded((v) => !v)}
              className="whitespace-nowrap px-3 py-1 rounded-full text-[11px] lowercase ring-1 ring-foreground/20 text-foreground/75 hover:text-foreground hover:ring-foreground/30 transition-colors"
            >
              {expanded ? "– less" : `+ more`}
            </button>
          )}
        </div>
      </Field>


      <div
        inert={!jacketComplete}
        aria-hidden={!jacketComplete}
        className={cn(
          "grid transition-all duration-500 ease-out",
          jacketComplete
            ? "grid-rows-[1fr] opacity-100 translate-y-0 pt-3"
            : "grid-rows-[0fr] opacity-0 -translate-y-2 pointer-events-none",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <Field label="the opening drop" hint="page one">
            <div className="relative group">
              <textarea
                value={openingBeat}
                onChange={(e) => setOpeningBeat(e.target.value.slice(0, 280))}
                placeholder="280 characters. set the world. leave a door open for everyone else."
                rows={1}
                ref={(el) => {
                  if (el) {
                    el.style.height = "auto";
                    el.style.height = `${el.scrollHeight}px`;
                  }
                }}
                className="w-full bg-transparent outline-none font-serif text-xl leading-relaxed placeholder:text-foreground/65 border-b border-foreground/10 focus:border-foreground/40 transition-colors py-2 pr-10 resize-none overflow-hidden"
              />
              <DictateButton
                inactiveClassName="text-foreground/65 group-focus-within:text-foreground/75"
                className="absolute bottom-2 right-0"
                value={openingBeat}
                onChange={setOpeningBeat}
                maxLength={280}
              />
            </div>
            <div
              className={cn(
                "text-[10px] tabular-nums text-right",
                beatLen > 280 ? "text-rose-500" : beatLen > 240 ? "text-amber-500" : "text-foreground/60",
              )}
            >
              {beatLen} / 280
            </div>
            <OpeningCliffhangers text={openingBeat} setText={setOpeningBeat} context={{ title: title.trim(), tagline: tagline.trim(), genres: tags, cast }} />
          </Field>
        </div>
      </div>
    </div>
  );
}

function OpeningCliffhangers({ text, setText, context }: { text: string; setText: (v: string) => void; context: { title: string; tagline: string; genres: string[]; cast: CastMember[] } }) {
  const { user, openSignIn } = useFsUi();
  const qc = useQueryClient();
  const generate = useServerFn(generateCliffhangersFn);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [endings, setEndings] = useState<string[]>([]);
  const reqId = useRef(0);
  const trimmed = text.trim();
  const tooLong = trimmed.length > DROP_LIMIT - 20;
  const paid = endings.length > 0;

  const run = async () => {
    if (!user) { openSignIn(); return; }
    if (!trimmed || tooLong || generating) return;
    const id = ++reqId.current;
    setGenerating(true);
    setError(null);
    try {
      const result = await generate({ data: { text, parentText: "", context, paid, avoid: endings } });
      if (id !== reqId.current) return;
      if (result.error) setError(result.error);
      else {
        setEndings((prev) => [...prev, ...result.endings.filter((e) => !prev.includes(e))]);
        if (paid) void qc.invalidateQueries({ queryKey: ["wallet"] });
      }
    } catch {
      if (id === reqId.current) setError("couldn’t create endings right now. your draft is safe.");
    } finally {
      if (id === reqId.current) setGenerating(false);
    }
  };

  return (
    <div className="space-y-2 pt-1">
      <div aria-live="polite" className="space-y-1">
        {endings.map((ending, i) => {
          const fits = appendCliffhanger(text, ending) !== null;
          return (
            <button
              key={ending}
              type="button"
              disabled={!fits}
              aria-label={`add cliffhanger ${i + 1}`}
              onClick={() => {
                const combined = appendCliffhanger(text, ending);
                if (combined !== null) setText(combined);
              }}
              className="w-full flex items-start justify-between gap-2 rounded-lg px-3 py-2 text-left font-serif text-[14px] text-foreground/75 hover:bg-foreground/[0.04] disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <span className="min-w-0">{ending}</span>
              <Plus className="size-4 shrink-0 mt-0.5" />
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => void run()}
        disabled={generating || !trimmed || tooLong}
        title={tooLong ? "leave at least 20 characters for an ending" : undefined}
        className="w-full inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-[12px] lowercase text-foreground/65 ring-1 ring-foreground/20 hover:text-foreground hover:ring-foreground/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {generating ? <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" /> : <Sparkles className="size-3.5" />}
        {generating ? "finding cliffhangers…" : paid ? "add three more cliffhangers" : "add three cliffhangers"}
        {paid && !generating && (
          <span className="inline-flex items-center gap-0.5 text-foreground/70 tabular-nums">
            · {EXTRA_CLIFFHANGERS_COST} <Star className="size-3 fill-current" aria-label="stars" />
          </span>
        )}
      </button>
      {error && <p role="alert" className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
}

function CastChips({ cast, setCast, loading }: { cast: CastMember[]; setCast: (v: CastMember[]) => void; loading: boolean }) {
  const [editing, setEditing] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [anchor, setAnchor] = useState("");
  const open = (i: number | null) => {
    setEditing(i ?? -1);
    setName(i === null ? "" : cast[i]?.name ?? "");
    setAnchor(i === null ? "" : cast[i]?.anchor ?? "");
  };
  const save = () => {
    if (editing === null) return;
    const next = [...cast];
    const item = { name: name.trim(), anchor: anchor.trim() };
    if (!item.name) next.splice(editing, 1);
    else if (editing === -1) next.push(item);
    else next[editing] = item;
    setCast(normalizeCast(next));
    setEditing(null);
  };
  return (
    <div className="space-y-1.5" data-testid="cast-chips">
      <label className="text-[10px] tracking-widest uppercase text-foreground/65">
        cast <span className="normal-case tracking-normal text-foreground/60">· {loading ? "detecting…" : "auto-detected"}</span>
      </label>
      <div className="flex flex-wrap gap-1.5">
        {cast.map((c, i) => (
          <span key={c.name} className="inline-flex items-center rounded-full ring-1 ring-foreground/20 text-[11px] text-foreground/75">
            <button type="button" onClick={() => open(i)} className="pl-3 pr-1 py-1 hover:text-foreground">
              {c.name}{c.anchor && <span className="text-foreground/65"> · {c.anchor}</span>}
            </button>
            <button type="button" aria-label={`remove ${c.name}`} onClick={() => setCast(cast.filter((_, j) => j !== i))} className="pr-2.5 pl-1 py-1 text-foreground/60 hover:text-foreground">×</button>
          </span>
        ))}
        {!loading && cast.length < CAST_MAX && (
          <button type="button" onClick={() => open(null)} className="px-3 py-1 rounded-full text-[11px] lowercase ring-1 ring-dashed ring-foreground/20 text-foreground/70 hover:text-foreground">+ add</button>
        )}
      </div>
      {editing !== null ? (
        <div className="flex items-center gap-2 pt-1 animate-in fade-in duration-200">
          <input autoFocus value={name} onChange={(e) => setName(e.target.value.slice(0, 40))} placeholder="Name" aria-label="character name"
            className="w-24 bg-transparent outline-none text-[12px] border-b border-foreground/15 focus:border-foreground/40 py-1" />
          <input value={anchor} onChange={(e) => setAnchor(e.target.value.slice(0, 60))} placeholder="role or look" aria-label="character description"
            onKeyDown={(e) => { if (e.key === "Enter") save(); }}
            className="flex-1 min-w-0 bg-transparent outline-none text-[12px] border-b border-foreground/15 focus:border-foreground/40 py-1" />
          <button type="button" onClick={save} className="px-2.5 py-1 rounded-full bg-foreground text-background text-[11px] lowercase">save</button>
        </div>
      ) : (
        <p className="text-[10px] text-foreground/60 lowercase">{cast.length ? "tap to edit or remove · keeps characters consistent in art and cliffhangers" : loading ? "" : "no named characters found"}</p>
      )}
    </div>
  );
}
