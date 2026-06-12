import { useState } from "react";
import { Loader2, Sparkles, Lock, RefreshCw } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { cn } from "@/lib/utils";
import { streamImage } from "@/lib/streamImage";
import { uploadGeneratedCover } from "@/lib/cover.functions";
import { createStoryFn } from "@/lib/story.functions";
import { toast } from "sonner";
import { useFsUi } from "../FsUiContext";

export type FirstStoryResult = {
  id: string;
  title: string;
};

export function StepFirstStory({
  onCreated,
  busyChange,
}: {
  onCreated: (s: FirstStoryResult) => void;
  busyChange?: (busy: boolean) => void;
}) {
  const { user, openSignIn } = useFsUi();
  const uploadCover = useServerFn(uploadGeneratedCover);
  const createStory = useServerFn(createStoryFn);

  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [beat, setBeat] = useState("");
  const [preview, setPreview] = useState<{ dataUrl: string; isFinal: boolean } | null>(null);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [hasGeneratedOnce, setHasGeneratedOnce] = useState(false);

  const titleOk = title.trim().length >= 3 && title.trim().length <= 80;
  const taglineOk = tagline.trim().length >= 8 && tagline.trim().length <= 160;
  const beatOk = beat.trim().length >= 10 && beat.trim().length <= 280;
  const canGenerate = titleOk && taglineOk && !generating;
  const canSubmit = titleOk && taglineOk && beatOk && !submitting && !!user;

  const setBusy = (b: boolean) => {
    setSubmitting(b);
    busyChange?.(b);
  };

  const generate = async () => {
    if (!canGenerate) return;
    if (hasGeneratedOnce) {
      toast.info("regenerating covers is a pro feature — coming soon.");
      return;
    }
    setGenerating(true);
    setPreview(null);
    try {
      await streamImage(
        "/api/generate-cover",
        { title, tagline, openingBeat: beat },
        (frame) => setPreview({ dataUrl: frame.dataUrl, isFinal: frame.isFinal }),
      );
      setHasGeneratedOnce(true);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "generation failed";
      if (msg.includes("402") || msg.toLowerCase().includes("credit")) {
        toast.error("ai credits exhausted. add credits in workspace settings.");
      } else {
        toast.error(msg.toLowerCase());
      }
      setPreview(null);
    } finally {
      setGenerating(false);
    }
  };

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    try {
      let coverUrl: string | undefined;
      if (preview?.isFinal) {
        try {
          const optimized = await optimizeForUpload(preview.dataUrl);
          const { url } = await uploadCover({
            data: { b64: optimized.b64, contentType: optimized.contentType },
          });
          coverUrl = url;
        } catch (e) {
          // Non-blocking: open the story without the AI cover if upload fails.
          console.warn("cover upload failed", e);
        }
      }

      const { id } = await createStory({
        data: {
          title: title.trim(),
          tagline: tagline.trim(),
          synopsis: tagline.trim(),
          openingBeat: beat.trim(),
          gradient: "from-stone-200 to-stone-400",
          coverUrl,
          tags: ["origin"],
          cadenceHours: 24,
        },
      });
      onCreated({ id, title: title.trim().toLowerCase() });
    } catch (e) {
      toast.error(e instanceof Error ? e.message.toLowerCase() : "couldn't create your story");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="text-[10px] tracking-[0.3em] uppercase text-ink/45">
        No. 04 &mdash; Your First Story
      </div>
      <h2 className="font-serif text-[36px] leading-[1.08] text-ink text-balance">
        Now write the first line of your own.
      </h2>
      <p className="font-serif italic text-[15px] leading-snug text-ink/65">
        Three fields. Readers will take it from here.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_120px] gap-5 pt-1">
        <div className="space-y-5 min-w-0">
          {/* Title */}
          <Field label="title" hint={`${title.length}/80`}>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value.slice(0, 80))}
              placeholder="a working title — you can change it later"
              maxLength={80}
              className="w-full bg-transparent outline-none font-serif text-2xl text-ink placeholder:text-ink/25 placeholder:italic placeholder:text-base"
            />
          </Field>

          {/* Tagline */}
          <Field label="tagline" hint={`${tagline.length}/160`}>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value.slice(0, 160))}
              placeholder="one sentence that makes a stranger curious"
              maxLength={160}
              className="w-full bg-transparent outline-none font-serif italic text-[16px] text-ink/85 placeholder:text-ink/25"
            />
          </Field>

          {/* First beat */}
          <Field label="first beat" hint={`${beat.length}/280`}>
            <textarea
              value={beat}
              onChange={(e) => setBeat(e.target.value.slice(0, 280))}
              placeholder="the first line of canon. set the scene, leave a hook."
              maxLength={280}
              rows={3}
              className="w-full bg-transparent outline-none font-serif text-[15px] text-ink/85 placeholder:text-ink/25 placeholder:italic resize-none leading-relaxed"
            />
          </Field>
        </div>

        {/* Cover preview / generator */}
        <div className="space-y-2">
          <div className="text-[10px] tracking-[0.25em] uppercase text-ink/45 border-b border-ink/15 pb-1">
            cover
          </div>
          <div className="relative aspect-[3/4] border border-ink/20 bg-paper-tint overflow-hidden">
            {preview ? (
              <img
                src={preview.dataUrl}
                alt="generated cover"
                className={cn(
                  "absolute inset-0 size-full object-cover transition-[filter] duration-500",
                  preview.isFinal ? "blur-0" : "blur-2xl scale-105",
                )}
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-ink/30">
                <svg viewBox="0 0 60 80" className="w-12 h-16" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <rect x="5" y="5" width="50" height="70" />
                  <path d="M5 60 L 25 38 L 38 50 L 55 30" />
                  <circle cx="42" cy="20" r="4" />
                </svg>
              </div>
            )}
            {generating && (
              <div className="absolute inset-0 flex items-center justify-center bg-paper/40 backdrop-blur-sm">
                <Loader2 className="size-4 animate-spin text-ink/70" />
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={generate}
            disabled={!canGenerate}
            className={cn(
              "w-full px-2 py-2 text-[10px] tracking-[0.2em] uppercase inline-flex items-center justify-center gap-1.5 border transition-colors",
              canGenerate
                ? "border-ink text-ink hover:bg-ink hover:text-paper"
                : "border-ink/20 text-ink/35 cursor-not-allowed",
              hasGeneratedOnce && !generating && "border-ink/20 text-ink/45",
            )}
          >
            {generating ? (
              <Loader2 className="size-3 animate-spin" />
            ) : hasGeneratedOnce ? (
              <Lock className="size-3" />
            ) : preview ? (
              <RefreshCw className="size-3" />
            ) : (
              <Sparkles className="size-3" />
            )}
            {generating ? "drawing" : hasGeneratedOnce ? "pro · regenerate" : preview ? "redraw" : "draw cover"}
          </button>
          {!canGenerate && !generating && !preview && (
            <p className="text-[10px] text-ink/40 italic leading-snug">
              fill the title and tagline first.
            </p>
          )}
        </div>
      </div>

      {/* Submit */}
      <div className="pt-2 border-t border-ink/15 flex items-center justify-between gap-3 flex-wrap">
        <p className="text-[11px] text-ink/45 italic">
          {user
            ? "season one will open the moment you publish."
            : "sign in first — your story needs a name on it."}
        </p>
        {user ? (
          <button
            type="button"
            onClick={submit}
            disabled={!canSubmit}
            className={cn(
              "inline-flex items-center gap-2 px-5 py-2.5 text-[11px] tracking-[0.25em] uppercase font-medium border transition-colors",
              canSubmit
                ? "border-ink bg-ink text-paper hover:bg-paper hover:text-ink"
                : "border-ink/20 text-ink/30 cursor-not-allowed",
            )}
          >
            {submitting ? <Loader2 className="size-3.5 animate-spin" /> : null}
            {submitting ? "publishing" : "publish"}
          </button>
        ) : (
          <button
            type="button"
            onClick={openSignIn}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-[11px] tracking-[0.25em] uppercase font-medium border border-ink bg-ink text-paper hover:bg-paper hover:text-ink transition-colors"
          >
            sign in to publish
          </button>
        )}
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
    <div className="border-b border-ink/20 focus-within:border-ink pb-1.5">
      <div className="flex items-baseline justify-between mb-0.5">
        <span className="text-[10px] tracking-[0.25em] uppercase text-ink/45">{label}</span>
        {hint && (
          <span className="text-[9px] text-ink/35 tabular-nums">{hint}</span>
        )}
      </div>
      {children}
    </div>
  );
}

async function optimizeForUpload(
  dataUrl: string,
): Promise<{ b64: string; contentType: "image/webp" | "image/jpeg" }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("could not decode generated image"));
    i.src = dataUrl;
  });

  const targetW = 768;
  const targetH = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");

  const srcAspect = img.width / img.height;
  const dstAspect = targetW / targetH;
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (srcAspect > dstAspect) {
    sw = img.height * dstAspect;
    sx = (img.width - sw) / 2;
  } else if (srcAspect < dstAspect) {
    sh = img.width / dstAspect;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

  const tryEncode = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), type, quality));

  let blob = await tryEncode("image/webp", 0.82);
  let contentType: "image/webp" | "image/jpeg" = "image/webp";
  if (!blob || blob.type !== "image/webp") {
    blob = await tryEncode("image/jpeg", 0.85);
    contentType = "image/jpeg";
  }
  if (!blob) throw new Error("could not encode cover image");

  const buf = await blob.arrayBuffer();
  let binary = "";
  const bytes = new Uint8Array(buf);
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return { b64: btoa(binary), contentType };
}
