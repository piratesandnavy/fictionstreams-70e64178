import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { type StoryTag } from "@/lib/mock-stories";
import { useFsUi } from "@/components/fs/FsUiContext";
import { Sparkles, Wand2, ImageIcon } from "lucide-react";
import { BackButton } from "@/components/fs/BackButton";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { createStoryFn } from "@/lib/story.functions";
import { CoverPickerDialog } from "@/components/fs/CoverPickerDialog";
import { DesktopShell, RailSection } from "@/components/fs/DesktopShell";
import { FirstPublishOverlay } from "@/components/fs/intro/FirstPublishOverlay";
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

const GRADIENTS: { id: string; label: string; gradient: string }[] = [
  { id: "ember", label: "ember", gradient: "from-rose-300/50 via-amber-200/40 to-orange-200/40" },
  { id: "ocean", label: "ocean", gradient: "from-sky-300/50 via-cyan-200/40 to-emerald-200/40" },
  { id: "violet", label: "violet", gradient: "from-violet-300/50 via-fuchsia-200/40 to-rose-200/40" },
  { id: "stone", label: "stone", gradient: "from-stone-300/50 via-neutral-200/40 to-zinc-200/40" },
  { id: "forest", label: "forest", gradient: "from-emerald-300/50 via-teal-200/40 to-lime-200/30" },
  { id: "noir", label: "noir", gradient: "from-zinc-700/40 via-slate-600/30 to-stone-700/40" },
];

const ALL_TAGS: { id: StoryTag; label: string }[] = [
  { id: "noir", label: "noir" },
  { id: "horror", label: "horror" },
  { id: "sci-fi", label: "sci-fi" },
  { id: "literary", label: "literary" },
  { id: "mystery", label: "mystery" },
  { id: "romance", label: "romance" },
];

const CADENCE: { id: string; label: string; hours: number; desc: string }[] = [
  { id: "rapid", label: "rapid · 1h", hours: 1, desc: "for a live event. burns hot, ends fast." },
  { id: "daily", label: "daily · 24h", hours: 24, desc: "a beat a day. casual readers stay caught up." },
  { id: "weekly", label: "weekly · 7d", hours: 168, desc: "long arcs. seasonal cadence." },
];

// transparent 1x1 SVG so cards render the gradient cleanly without an image asset.
const BLANK_COVER =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'/>";
void BLANK_COVER;



function CreateStoryRoute() {
  const navigate = useNavigate();
  const { user, openSignIn, addNotification } = useFsUi();
  const qc = useQueryClient();
  const create = useServerFn(createStoryFn);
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
  const [gradientId, setGradientId] = useState(GRADIENTS[0].id);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [openingBeat, setOpeningBeat] = useState("");
  const [cadenceId, setCadenceId] = useState(CADENCE[1].id);
  const [firstPublishStoryId, setFirstPublishStoryId] = useState<string | null>(null);

  const gradient = GRADIENTS.find((g) => g.id === gradientId)!;
  const cadence = CADENCE.find((c) => c.id === cadenceId)!;
  const beatLen = openingBeat.length;
  const titleOk = title.trim().length >= 3 && tagline.trim().length >= 8;
  const beatOk = beatLen >= 10 && beatLen <= 280;
  const tagsOk = tags.length >= 1;

  const canAdvance =
    step === 0 ? titleOk && tagsOk && beatOk : true;

  const STEPS = ["the pitch", "cover", "cadence & launch"];

  const toggleTag = (t: StoryTag) =>
    setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t].slice(0, 3)));

  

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
        gradient: gradient.gradient,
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
                  state === "active" && "bg-accent/10 text-foreground",
                  state === "done" && "text-foreground/70 hover:bg-foreground/[0.03]",
                  state === "todo" && "text-foreground/35 cursor-not-allowed",
                )}
              >
                <span
                  className={cn(
                    "size-5 rounded-full inline-flex items-center justify-center text-[10px] tabular-nums",
                    state === "active" && "bg-accent text-background",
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
            gradient.gradient,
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
        {/* mini map — mobile only (left rail on desktop) */}
        <div className="flex items-center gap-2 mb-8 lg:hidden">
          {STEPS.map((label, i) => (
            <div key={label} className="flex-1">

              <div
                className={cn(
                  "h-0.5 rounded-full transition-colors",
                  i < step ? "bg-foreground/70" : i === step ? "bg-accent" : "bg-foreground/10",
                )}
              />
              <div
                className={cn(
                  "text-[9px] tracking-widest uppercase mt-1.5",
                  i === step ? "text-accent" : "text-foreground/35",
                )}
              >
                {label}
              </div>
            </div>
          ))}
        </div>

        {/* live preview card — only on cover step */}
        {step === 1 && (
          <div className="mb-8 lg:hidden">

            <button
              type="button"
              onClick={() => setCoverPickerOpen(true)}
              className={cn(
                "aspect-[16/5] w-full rounded-2xl bg-gradient-to-br relative overflow-hidden ring-1 ring-foreground/5 group block text-left",
                gradient.gradient,
              )}
              aria-label="change cover image"
            >
              {coverUrl && (
                <img
                  src={coverUrl}
                  alt=""
                  className="absolute inset-0 size-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-foreground/10 to-transparent" />
              <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 px-2 py-1 rounded-full bg-foreground/60 backdrop-blur-sm text-[10px] lowercase text-background">
                <ImageIcon className="size-3" />
                change cover
              </div>
              <div className="absolute bottom-3 left-4 right-4">
                <h2 className="font-serif text-2xl lowercase text-background drop-shadow-sm line-clamp-2 leading-tight">
                  {title.trim().toLowerCase() || "untitled story"}
                </h2>
                <p className="text-[11px] text-background/85 lowercase mt-1 line-clamp-2">
                  {tagline.trim().toLowerCase() || "a line that pulls a reader in."}
                </p>
              </div>
              {tags.length > 0 && (
                <div className="absolute top-3 left-3 flex gap-1.5">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="text-[9px] text-background/95 lowercase bg-foreground/40 backdrop-blur-sm px-2 py-0.5 rounded-full"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </button>
            <p className="text-[10px] text-foreground/35 lowercase mt-1.5 text-center">
              tap the cover to choose an image
            </p>
          </div>
        )}

        <CoverPickerDialog
          open={coverPickerOpen}
          onOpenChange={setCoverPickerOpen}
          current={coverUrl}
          onPick={setCoverUrl}
          title={title}
          tagline={tagline}
          openingBeat={openingBeat}
        />

        {step === 0 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <Field label="title" hint="lowercase looks best. 3+ characters.">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="the long quiet"
                maxLength={60}
                className="w-full bg-transparent outline-none text-2xl font-serif lowercase placeholder:text-foreground/25 border-b border-foreground/10 focus:border-foreground/40 transition-colors py-2"
              />
            </Field>
            <Field
              label="tagline"
              hint="one sentence. the line that makes a reader click."
            >
              <textarea
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="every radio on earth stopped playing music at the same time."
                rows={2}
                maxLength={140}
                className="w-full bg-transparent outline-none text-base font-serif lowercase placeholder:text-foreground/25 border-b border-foreground/10 focus:border-foreground/40 transition-colors py-2 resize-none"
              />
              <div className="text-[10px] text-foreground/35 tabular-nums text-right">
                {tagline.length}/140
              </div>
            </Field>
            <Field
              label="the opening epoch"
              hint="280 characters. set the world. leave a door open for everyone else."
            >
              <textarea
                value={openingBeat}
                onChange={(e) => setOpeningBeat(e.target.value.slice(0, 280))}
                placeholder="the static on the radio didn't sound like noise anymore. it sounded like someone trying to remember a name."
                rows={5}
                className="w-full bg-[#f4ede0]/60 outline-none font-serif italic text-[15px] leading-snug placeholder:text-foreground/35 rounded-xl p-5 ring-1 ring-foreground/15 focus:ring-foreground/50 transition-colors resize-none"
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
              <div className="flex items-start gap-2 pt-1">
                <Wand2 className="size-3 text-foreground/40 shrink-0 mt-[3px]" />
                <p className="text-[11px] font-serif italic text-foreground/45 lowercase leading-snug">
                  tip: end the opening epoch on a question, an object, or a sound. give the next reader something to grab.
                </p>
              </div>
            </Field>
            <Field label="genre · pick up to 3" hint={tagsOk ? " " : "pick at least one."}>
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
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <Field label="cover image" hint="tap the preview above to pick or generate.">
              <button
                type="button"
                onClick={() => setCoverPickerOpen(true)}
                className="w-full text-left p-3 rounded-xl ring-1 ring-foreground/10 hover:ring-foreground/30 transition-colors flex items-center gap-3"
              >
                <ImageIcon className="size-4 text-foreground/50" />
                <span className="text-[12px] lowercase text-foreground/70">
                  {coverUrl ? "change cover image" : "choose or generate a cover"}
                </span>
              </button>
            </Field>
            <Field label="cover gradient" hint="shown when no image is set.">
              <div className="grid grid-cols-3 gap-2">
                {GRADIENTS.map((g) => {
                  const active = g.id === gradientId;
                  return (
                    <button
                      key={g.id}
                      onClick={() => setGradientId(g.id)}
                      className={cn(
                        "aspect-[3/2] rounded-lg bg-gradient-to-br ring-1 transition-all",
                        g.gradient,
                        active ? "ring-foreground scale-[1.02]" : "ring-foreground/10 hover:ring-foreground/30",
                      )}
                      aria-label={g.label}
                    />
                  );
                })}
              </div>
            </Field>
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
                          ? "ring-accent/50 bg-accent/5"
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
          {step < STEPS.length - 1 ? (
            <button
              onClick={() => canAdvance && setStep((s) => s + 1)}
              disabled={!canAdvance}
              className={cn(
                "px-5 py-2.5 rounded-full text-[12px] lowercase font-medium transition-all",
                canAdvance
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
                  ? "bg-accent/60 text-background cursor-wait"
                  : "bg-accent text-background hover:opacity-90",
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
