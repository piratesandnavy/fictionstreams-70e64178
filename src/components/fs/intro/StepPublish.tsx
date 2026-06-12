import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useFsUi } from "../FsUiContext";
import { uploadGeneratedCover } from "@/lib/cover.functions";
import { createStoryFn } from "@/lib/story.functions";
import { toast } from "sonner";
import type { DraftFields } from "./StepDraft";

export type PublishedStory = { id: string; title: string };

export function StepPublish({
  draft,
  coverDataUrl,
  published,
  onPublished,
  onBusyChange,
}: {
  draft: DraftFields;
  coverDataUrl: string | null;
  published: PublishedStory | null;
  onPublished: (s: PublishedStory) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const { user, openSignIn } = useFsUi();
  const uploadCover = useServerFn(uploadGeneratedCover);
  const createStory = useServerFn(createStoryFn);

  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "uploading" | "saving" | "done">(
    published ? "done" : "idle",
  );
  const submittingRef = useRef(false);

  const publish = async () => {
    if (submittingRef.current || published) return;
    submittingRef.current = true;
    setError(null);
    onBusyChange(true);
    try {
      let coverUrl: string | undefined;
      if (coverDataUrl) {
        setPhase("uploading");
        try {
          const optimized = await optimizeForUpload(coverDataUrl);
          const { url } = await uploadCover({
            data: { b64: optimized.b64, contentType: optimized.contentType },
          });
          coverUrl = url;
        } catch (e) {
          console.warn("cover upload failed", e);
        }
      }
      setPhase("saving");
      const { id } = await createStory({
        data: {
          title: draft.title.trim(),
          tagline: draft.tagline.trim(),
          synopsis: draft.tagline.trim(),
          openingBeat: draft.beat.trim() || draft.tagline.trim(),
          gradient: "from-stone-200 to-stone-400",
          coverUrl,
          tags: ["origin"],
          cadenceHours: 24,
        },
      });
      onPublished({ id, title: draft.title.trim().toLowerCase() });
      setPhase("done");
    } catch (e) {
      const msg = e instanceof Error ? e.message.toLowerCase() : "couldn't publish your story";
      setError(msg);
      toast.error(msg);
      setPhase("idle");
    } finally {
      submittingRef.current = false;
      onBusyChange(false);
    }
  };

  // Auto-publish the moment the user signs in.
  useEffect(() => {
    if (user && !published && phase === "idle") {
      void publish();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const busy = phase === "uploading" || phase === "saving";

  return (
    <div className="space-y-7 animate-in fade-in duration-300">
      <div className="flex items-baseline justify-between border-b border-ink pb-2">
        <span className="text-[10px] tracking-[0.3em] uppercase text-ink/55">No. 05 — The Spine</span>
        <span className="text-[10px] tracking-[0.2em] uppercase text-ink/35 italic">sign &amp; save</span>
      </div>

      <h2 className="font-serif text-[36px] leading-[1.02] text-ink text-balance">
        Every issue needs a name on the spine.
      </h2>
      <p className="font-serif italic text-[15px] leading-snug text-ink/65">
        Sign in to keep your draft. We&rsquo;ll save the cover, open Season One, and put your handle on the byline.
      </p>

      {/* Byline preview */}
      <div className="border-y border-ink/20 py-4 space-y-1">
        <div className="font-serif text-[22px] text-ink leading-tight line-clamp-2">
          {draft.title || "Untitled"}
        </div>
        {draft.tagline && (
          <div className="font-serif italic text-[13px] text-ink/70 line-clamp-2">
            {draft.tagline}
          </div>
        )}
        <div className="text-[10px] tracking-[0.25em] uppercase text-ink/45 pt-1">
          by {user?.handle ?? <span className="italic text-ink/35">— your handle —</span>}
        </div>
      </div>

      <div className="pt-1">
        {!user ? (
          <button
            type="button"
            onClick={openSignIn}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-[11px] tracking-[0.25em] uppercase font-medium border border-ink bg-ink text-paper hover:bg-paper hover:text-ink transition-colors"
          >
            sign in to publish
          </button>
        ) : busy ? (
          <div className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-[11px] tracking-[0.25em] uppercase font-medium border border-ink/40 text-ink/60">
            <Loader2 className="size-3.5 animate-spin" />
            {phase === "uploading" ? "saving the cover" : "publishing"}
          </div>
        ) : published ? (
          <div className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-[11px] tracking-[0.25em] uppercase font-medium border border-ink bg-paper-tint text-ink">
            published ·{" "}
            <span className="italic normal-case tracking-normal text-ink/70">
              &ldquo;{published.title}&rdquo;
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={publish}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-[11px] tracking-[0.25em] uppercase font-medium border border-ink bg-ink text-paper hover:bg-paper hover:text-ink transition-colors"
          >
            try again
          </button>
        )}
        {error && (
          <p className="text-[11px] text-[color:var(--color-vermillion)] italic pt-2">{error}</p>
        )}
      </div>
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
