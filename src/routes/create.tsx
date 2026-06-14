import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { type StoryTag } from "@/lib/mock-stories";
import { useFsUi } from "@/components/fs/FsUiContext";
import { Sparkles, Loader2, Check, Lock, RefreshCw } from "lucide-react";
import { BackButton } from "@/components/fs/BackButton";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { createStoryFn } from "@/lib/story.functions";
import { DesktopShell, RailSection } from "@/components/fs/DesktopShell";
import { FirstPublishOverlay } from "@/components/fs/intro/FirstPublishOverlay";
import { streamImage } from "@/lib/streamImage";
import { uploadGeneratedCover } from "@/lib/cover.functions";
import { optimizeForUpload } from "@/lib/cover-image";
import { toast } from "sonner";

export const Route = createFileRoute("/create")({
  head: () => ({
    meta: [
      { title: "start a story — fictionstreams" },
      { name: "description", content: "open a new collaborative story. write the first beat. set the cadence." },
    ],
  }),
  component: CreateStoryRoute,
});

const DEFAULT_GRADIENT = "from-stone-300/50 via-neutral-200/40 to-zinc-200/40";

const ALL_TAGS: { id: StoryTag; label: string }[] = [
  { id: "noir", label: "noir" },
  { id: "horror", label: "horror" },
  { id: "sci-fi", label: "sci-fi" },
  { id: "literary", label: "literary" },
  { id: "mystery", label: "mystery" },
  { id: "romance", label: "romance" },
  { id: "comedy", label: "comedy" },
];

const CADENCE: { id: string; label: string; hours: number; desc: string }[] = [
  { id: "rapid", label: "rapid · 1h", hours: 1, desc: "for a live event. burns hot, ends fast." },
  { id: "daily", label: "daily · 24h", hours: 24, desc: "a beat a day. casual readers stay caught up." },
  { id: "weekly", label: "weekly · 7d", hours: 168, desc: "long arcs. seasonal cadence." },
];

function CreateStoryRoute() {
  const navigate = useNavigate();
  const { user, openSignIn, addNotification } = useFsUi();
  const qc = useQueryClient();
  const create = useServerFn(createStoryFn);
  const uploadCover = useServerFn(uploadGeneratedCover);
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
    }) => create({ data: input }),
  });

  const [step, setStep] = useState(0);
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [tags, setTags] = useState<StoryTag[]>([]);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [openingBeat, setOpeningBeat] = useState("");
  const [cadenceId, setCadenceId] = useState(CADENCE[1].id);
  const [firstPublishStoryId, setFirstPublishStoryId] = useState<string | null>(null);

  // cover-generation state
  const [coverPreview, setCoverPreview] = useState<{ dataUrl: string; isFinal: boolean } | null>(null);
  const [coverGenerating, setCoverGenerating] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [coverSaving, setCoverSaving] = useState(false);
  const [coverPrompt, setCoverPrompt] = useState("");
  const triggeredRef = useRef(false);

  const cadence = CADENCE.find((c) => c.id === cadenceId)!;
  const beatLen = openingBeat.length;
  const titleOk = title.trim().length >= 3 && tagline.trim().length >= 8;
  const beatOk = beatLen >= 10 && beatLen <= 280;
  const tagsOk = tags.length >= 1;
  const step0Ok = titleOk && tagsOk && beatOk;

  const STEPS = ["the pitch", "cover", "cadence & launch"];

  const toggleTag = (t: StoryTag) =>
    setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t].slice(0, 3)));

  const generateCover = async () => {
    setCoverGenerating(true);
    setCoverPreview(null);
    setCoverError(null);
    try {
      await streamImage(
        "/api/generate-cover",
        { title, tagline, openingBeat, description: coverPrompt.trim() },
        (frame) => setCoverPreview(frame),
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : "generation failed";
      setCoverError(msg.toLowerCase());
      if (msg.includes("402") || msg.toLowerCase().includes("credit")) {
        toast.error("ai credits exhausted. add credits in workspace settings.");
      } else if (msg.includes("429")) {
        toast.error("too many requests. try again in a moment.");
      } else {
        toast.error(msg.toLowerCase());
      }
    } finally {
      setCoverGenerating(false);
    }
  };

  // auto-generate when entering step 1
  useEffect(() => {
    if (step === 1 && !triggeredRef.current && !coverUrl && !coverPreview && !coverGenerating) {
      triggeredRef.current = true;
      generateCover();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const useThisCover = async () => {
    if (!coverPreview?.isFinal || coverSaving) return;
    setCoverSaving(true);
    try {
      const optimized = await optimizeForUpload(coverPreview.dataUrl);
      const { url } = await uploadCover({
        data: { b64: optimized.b64, contentType: optimized.contentType },
      });
      setCoverUrl(url);
      setStep(2);
    } catch (e) {
      toast.error(e instanceof Error ? e.message.toLowerCase() : "could not save cover");
    } finally {
      setCoverSaving(false);
    }
  };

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
      },
      {
        onSuccess: (res) => {
          qc.invalidateQueries({ queryKey: ["stories"] });
          addNotification({
            type: "round_settled",
            storyId: res.id,
            text: `you opened a new story: *${title.trim().toLowerCase()}*.`,
          });
          const firstPublishSeen =
            typeof window !== "undefined" && localStorage.getItem("fs_first_publish_v1");
          if (!firstPublishSeen) {
            setFirstPublishStoryId(res.id);
          } else {
            navigate({ to: "/s/$storyId", params: { storyId: res.id } });
          }
        },
        onError: (e: Error) => toast.error(e.message),
      },
    );
  };

  const railLeft = (
    <RailSection label="steps">
      <ol className="space-y-1">
        {STEPS.map((label, i) => {
          const state = i < step ? "done" : i === step ? "active" : "todo";
          return (
            <li key={label}>
              <button
                onClick={() => i <= step && setStep(i)}
                disabled={i > step}
                className={cn(
                  "w-full text-left flex items-center gap-2.5 px-2 py-2 rounded-md text-[12px] lowercase transition-colors",
                  state === "active" && "bg-foreground/[0.04] text-foreground",
                  state === "done" && "text-foreground/70 hover:bg-foreground/[0.03]",
                  state === "todo" && "text-foreground/35 cursor-not-allowed",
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
            <div className="font-serif text-base lowercase text-background line-clamp-2 leading-tight">
              {title.trim().toLowerCase() || "untitled story"}
            </div>
            <div className="text-[10px] text-background/80 lowercase mt-1 line-clamp-2">
              {tagline.trim().toLowerCase() || "a line that pulls a reader in."}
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
            <span>opening</span>
            <span className="tabular-nums text-foreground/85">{beatLen}/280</span>
          </li>
        </ul>
      </RailSection>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      {firstPublishStoryId && (
        <FirstPublishOverlay
          newStoryId={firstPublishStoryId}
          onDismiss={() => setFirstPublishStoryId(null)}
        />
      )}
      <header className="sticky top-0 z-20 bg-background/85 backdrop-blur-sm">
        <div className="max-w-[520px] mx-auto px-6 py-3 flex items-center gap-3 lg:max-w-[1280px]">
          <BackButton fallback={{ to: "/" }} label="back to discovery" />
          <span className="font-serif text-sm lowercase text-foreground/60">start a story</span>
          <span className="ml-auto text-[10px] text-foreground/35 lowercase tabular-nums">
            {step + 1} / {STEPS.length}
          </span>
        </div>
      </header>

      <DesktopShell railTopClassName="top-14" left={railLeft} right={railRight} center={
      <main className="max-w-[520px] mx-auto px-6 pt-4 pb-40">
        {/* mini map — mobile only */}
        <div className="grid grid-cols-3 gap-2 mb-8 lg:hidden items-start">
          {STEPS.map((label, i) => (
            <div key={label}>
              <div
                className={cn(
                  "h-0.5 rounded-full transition-colors",
                  i < step ? "bg-foreground/70" : i === step ? "bg-foreground" : "bg-foreground/10",
                )}
              />
              <div
                className={cn(
                  "text-[9px] tracking-widest uppercase mt-1.5 leading-tight",
                  i === step ? "text-foreground" : "text-foreground/35",
                )}
              >
                {label}
              </div>
            </div>
          ))}
        </div>

        {step === 0 && (
          <div className="space-y-7 animate-in fade-in slide-in-from-right-4 duration-300">
            <Field label="title">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="lowercase looks best. 3+ characters."
                maxLength={60}
                className="w-full bg-transparent outline-none text-2xl font-serif lowercase placeholder:text-foreground/25 border-b border-foreground/10 focus:border-foreground/40 transition-colors py-2"
              />
            </Field>
            <Field label="tagline">
              <textarea
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="one sentence. the line that makes a reader click."
                rows={2}
                maxLength={140}
                className="w-full bg-transparent outline-none text-base font-serif lowercase placeholder:text-foreground/25 border-b border-foreground/10 focus:border-foreground/40 transition-colors py-2 resize-none"
              />
              <div className="text-[10px] text-foreground/35 tabular-nums text-right">
                {tagline.length}/140
              </div>
            </Field>
            <Field label="the opening epoch">
              <textarea
                value={openingBeat}
                onChange={(e) => setOpeningBeat(e.target.value.slice(0, 280))}
                placeholder="280 characters. set the world. leave a door open for everyone else."
                rows={5}
                className="w-full bg-transparent outline-none font-serif lowercase text-[15px] leading-snug placeholder:text-foreground/25 border-b border-foreground/10 focus:border-foreground/40 transition-colors py-2 resize-none"
              />
              <div
                className={cn(
                  "text-[10px] tabular-nums text-right",
                  beatLen > 280
                    ? "text-rose-500"
                    : beatLen > 240
                      ? "text-amber-500"
                      : "text-foreground/35",
                )}
              >
                {beatLen} / 280
              </div>
            </Field>
            <Field label="genre · pick up to 3">
              <div className="flex flex-wrap gap-1.5">
                {ALL_TAGS.map((t) => {
                  const on = tags.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      onClick={() => toggleTag(t.id)}
                      className={cn(
                        "px-2.5 py-1 rounded-full text-[11px] lowercase ring-1 transition-colors",
                        on
                          ? "bg-foreground text-background ring-foreground"
                          : "ring-foreground/10 text-foreground/55 hover:ring-foreground/30 hover:text-foreground",
                      )}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </Field>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300 flex flex-col items-center pt-2">
            <div className="w-full max-w-[340px] space-y-1.5">
              <label className="text-[10px] tracking-widest uppercase text-foreground/45">
                art direction · optional
              </label>
              <textarea
                value={coverPrompt}
                onChange={(e) => setCoverPrompt(e.target.value.slice(0, 200))}
                placeholder="e.g. rainy neon alley, lone swordsman, moody"
                rows={2}
                disabled={coverGenerating}
                className="w-full bg-transparent outline-none text-[13px] lowercase placeholder:text-foreground/25 border-b border-foreground/10 focus:border-foreground/40 transition-colors py-1.5 resize-none disabled:opacity-50"
              />
            </div>
            <div
              className={cn(
                "relative w-full max-w-[280px] aspect-[3/4] rounded-2xl overflow-hidden bg-gradient-to-br ring-1 ring-foreground/10",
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
              {!coverGenerating && !coverPreview && coverError && (
                <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
                  <p className="text-[11px] text-foreground/60 lowercase">{coverError}</p>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-3 left-3 right-3 pointer-events-none">
                <div className="font-serif text-lg lowercase text-background drop-shadow line-clamp-2 leading-tight">
                  {title.trim().toLowerCase() || "untitled"}
                </div>
              </div>
            </div>

            {coverPreview?.isFinal && !coverGenerating ? (
              <div className="grid grid-cols-2 gap-2 w-full max-w-[280px]">
                <button
                  onClick={() => toast.info("regenerate is a pro feature — coming soon.")}
                  disabled={coverSaving}
                  className="relative p-2.5 rounded-xl bg-foreground/[0.04] hover:bg-foreground/[0.08] text-foreground/55 text-[12px] lowercase inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40"
                >
                  <Lock className="size-3" />
                  regenerate
                  <span className="absolute -top-1.5 -right-1.5 text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-foreground text-background font-medium">
                    pro
                  </span>
                </button>
                <button
                  onClick={useThisCover}
                  disabled={coverSaving}
                  className="p-2.5 rounded-xl bg-foreground text-background text-[12px] lowercase inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  {coverSaving ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Check className="size-3.5" />
                  )}
                  use this cover
                </button>
              </div>
            ) : !coverGenerating && coverError ? (
              <button
                onClick={generateCover}
                className="p-2.5 px-5 rounded-xl bg-foreground text-background text-[12px] lowercase inline-flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="size-3.5" />
                try again
              </button>
            ) : null}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
            <Field label="round cadence" hint="how often does a new beat become canon?">
              <div className="space-y-2">
                {CADENCE.map((c) => {
                  const on = c.id === cadenceId;
                  return (
                    <button
                      key={c.id}
                      onClick={() => setCadenceId(c.id)}
                      className={cn(
                        "w-full text-left p-3 rounded-xl ring-1 transition-all",
                        on
                          ? "ring-foreground/40 bg-foreground/[0.04]"
                          : "ring-foreground/10 hover:ring-foreground/30",
                      )}
                    >
                      <div className="font-serif text-base lowercase">{c.label}</div>
                      <div className="text-[11px] text-foreground/55 lowercase mt-0.5">
                        {c.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </Field>

            <Field label="co-authors" hint="invite collaborators by @handle.">
              <div className="p-3 rounded-xl ring-1 ring-dashed ring-foreground/15 bg-foreground/[0.02] space-y-1.5">
                <input
                  disabled
                  placeholder="@handle, @handle …"
                  className="w-full bg-transparent outline-none text-[13px] lowercase placeholder:text-foreground/25 cursor-not-allowed"
                />
                <p className="text-[10px] text-foreground/35 lowercase">
                  coming soon — invite collaborators by @handle after launch.
                </p>
              </div>
            </Field>

            <div className="p-4 rounded-2xl ring-1 ring-foreground/10 bg-foreground/[0.02] space-y-2">
              <div className="text-[10px] tracking-widest uppercase text-foreground/35">
                ready to open
              </div>
              <div className="font-serif text-lg lowercase">{title.trim().toLowerCase()}</div>
              <p className="text-[11px] text-foreground/55 lowercase">
                first round closes in {cadence.label.split("·")[1].trim()}. you're the author —
                you can settle rounds and pin a season at any time.
              </p>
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
        <div className="max-w-[520px] mx-auto px-6 pt-4 pb-[max(env(safe-area-inset-bottom),16px)] flex items-center justify-between gap-3">
          <button
            onClick={() => (step === 0 ? navigate({ to: "/" }) : setStep((s) => s - 1))}
            className="text-[12px] text-foreground/55 hover:text-foreground lowercase"
          >
            {step === 0 ? "cancel" : "← back"}
          </button>

          {step === 0 ? (
            <button
              onClick={() => step0Ok && setStep(1)}
              disabled={!step0Ok}
              className={cn(
                "px-5 py-2.5 rounded-full text-[12px] lowercase font-medium transition-all inline-flex items-center gap-1.5",
                step0Ok
                  ? "bg-foreground text-background hover:opacity-90"
                  : "bg-foreground/10 text-foreground/30 cursor-not-allowed",
              )}
            >
              <Sparkles className="size-3.5" />
              create a cover image
            </button>
          ) : step === 1 ? (
            <button
              onClick={() => coverUrl && setStep(2)}
              disabled={!coverUrl}
              className={cn(
                "px-5 py-2.5 rounded-full text-[12px] lowercase font-medium transition-all",
                coverUrl
                  ? "bg-foreground text-background hover:opacity-90"
                  : "bg-foreground/10 text-foreground/30 cursor-not-allowed",
              )}
            >
              next →
            </button>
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
              {createMut.isPending ? "opening…" : "open the season"}
            </button>
          )}
        </div>
      </div>
    </div>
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
        <label className="text-[10px] tracking-widest uppercase text-foreground/45">{label}</label>
        {hint && <span className="text-[10px] text-foreground/35 lowercase">{hint}</span>}
      </div>
      {children}
    </div>
  );
}
