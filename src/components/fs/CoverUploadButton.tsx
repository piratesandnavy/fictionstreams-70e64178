import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { uploadGeneratedCover } from "@/lib/cover.functions";
import { optimizeForUpload } from "@/lib/cover-image";

const MAX_BYTES = 15 * 1024 * 1024;

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("could not read that image"));
    r.readAsDataURL(file);
  });
}

/** Pick an image from the device, crop it to 3:4, optimize and save it as a cover. */
export function CoverUploadButton({
  onUploaded,
  variant = "pill",
}: {
  onUploaded: (url: string) => void;
  variant?: "pill" | "dropzone";
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const upload = useServerFn(uploadGeneratedCover);

  const handle = async (file: File | undefined) => {
    if (!file || busy) return;
    if (!file.type.startsWith("image/")) return void toast.error("please choose an image file.");
    if (file.size > MAX_BYTES) return void toast.error("that image is over 15 mb.");
    setBusy(true);
    try {
      const optimized = await optimizeForUpload(await readAsDataUrl(file));
      const { url } = await upload({ data: { b64: optimized.b64, contentType: optimized.contentType } });
      onUploaded(url);
      toast.success("cover uploaded");
    } catch {
      toast.error("couldn't upload that cover. please try another image.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="choose cover image"
        onChange={(e) => void handle(e.target.files?.[0])}
      />
      {variant === "dropzone" ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); void handle(e.dataTransfer.files?.[0]); }}
          className="w-full rounded-xl border border-dashed border-foreground/25 p-8 text-center bg-foreground/[0.02] hover:bg-foreground/[0.05] space-y-2 transition-colors disabled:opacity-60"
        >
          {busy ? <Loader2 className="size-5 mx-auto animate-spin text-foreground/70" /> : <Upload className="size-5 mx-auto text-foreground/70" />}
          <p className="text-[13px] text-foreground/85 lowercase">{busy ? "uploading your cover…" : "upload your own cover"}</p>
          <p className="text-[11px] text-foreground/60 lowercase">tap to choose an image · cropped to 3:4 automatically</p>
        </button>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          className={cn("px-4 py-2 rounded-full ring-1 ring-foreground/25 text-[12px] lowercase text-foreground/85 inline-flex items-center gap-1.5 hover:ring-foreground/50 disabled:opacity-60")}
        >
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />}
          {busy ? "uploading…" : "upload your own cover"}
        </button>
      )}
    </>
  );
}
