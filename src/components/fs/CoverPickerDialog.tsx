import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Sparkles, Upload, ImageIcon, Check, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import leather from "@/assets/covers/templates/leather.jpg.asset.json";
import linen from "@/assets/covers/templates/linen.jpg.asset.json";
import paper from "@/assets/covers/templates/paper.jpg.asset.json";
import noir from "@/assets/covers/templates/noir.jpg.asset.json";
import velvet from "@/assets/covers/templates/velvet.jpg.asset.json";
import gilded from "@/assets/covers/templates/gilded.jpg.asset.json";
import marble from "@/assets/covers/templates/marble.jpg.asset.json";
import nebula from "@/assets/covers/templates/nebula.jpg.asset.json";
import { streamImage } from "@/lib/streamImage";
import { uploadGeneratedCover } from "@/lib/cover.functions";
import { optimizeForUpload } from "@/lib/cover-image";
import { friendlyAiError } from "@/lib/ai-errors";
import { CoverUploadButton } from "@/components/fs/CoverUploadButton";
import { ART_STYLES, artStyleLabel, DEFAULT_ART_STYLE, isProArtStyle, type ArtStyleId } from "@/lib/art-styles";
import { Button } from "@/components/ui/button";
import { ProStyleBadge } from "@/components/fs/ProStyleBadge";
import { useArtStyleAccess } from "@/lib/use-art-style-access";
import { useFsUi } from "@/components/fs/FsUiContext";

const GALLERY: { id: string; label: string; url: string }[] = [
  { id: "leather", label: "leather", url: leather.url },
  { id: "linen", label: "linen", url: linen.url },
  { id: "paper", label: "parchment", url: paper.url },
  { id: "noir", label: "noir", url: noir.url },
  { id: "velvet", label: "velvet", url: velvet.url },
  { id: "gilded", label: "gilded", url: gilded.url },
  { id: "marble", label: "marble", url: marble.url },
  { id: "nebula", label: "nebula", url: nebula.url },
];

export function CoverPickerDialog({
  open,
  onOpenChange,
  current,
  onPick,
  title = "",
  tagline = "",
  openingBeat = "",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  current: string | null;
  onPick: (url: string | null, coverStyle?: ArtStyleId) => void;
  title?: string;
  tagline?: string;
  openingBeat?: string;
}) {
  const [aiPrompt, setAiPrompt] = useState("");
  const [coverStyle, setCoverStyle] = useState<ArtStyleId>(DEFAULT_ART_STYLE);
  const [preview, setPreview] = useState<{ dataUrl: string; b64: string; isFinal: boolean; style: ArtStyleId } | null>(
    null,
  );
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const uploadCover = useServerFn(uploadGeneratedCover);
  const { openStore } = useFsUi();
  const { isPro } = useArtStyleAccess();

  const hasStoryContext = title.trim().length >= 3 || aiPrompt.trim().length >= 4;
  const selectedProLocked = isProArtStyle(coverStyle) && !isPro;

  const pick = (url: string | null) => {
    onPick(url);
    onOpenChange(false);
  };

  const generate = async () => {
    if (!hasStoryContext || generating) return;
    if (selectedProLocked) {
      openStore();
      return;
    }
    setGenerating(true);
    setPreview(null);
    const requestedStyle = coverStyle;
    try {
      await streamImage(
        "/api/generate-cover",
        { title, tagline, openingBeat, description: aiPrompt.trim(), style: requestedStyle },
        (frame) => setPreview({ ...frame, style: requestedStyle }),
      );
    } catch (e) {
      toast.error(friendlyAiError(e).message);
      setPreview(null);
    } finally {
      setGenerating(false);
    }
  };

  const useThis = async () => {
    if (!preview?.isFinal || saving) return;
    setSaving(true);
    try {
      // Resize to display size (768x1024, 3:4) and re-encode as WebP — cuts
      // stored file size ~10x vs the raw model PNG. Covers never render larger
      // than ~480px wide so this is visually lossless in-app.
      const optimized = await optimizeForUpload(preview.dataUrl);
      const { url } = await uploadCover({
        data: { b64: optimized.b64, contentType: optimized.contentType },
      });
      onPick(url, preview.style);
      setPreview(null);
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message.toLowerCase() : "could not save cover");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-background border-foreground/10 sm:max-w-[460px] rounded-2xl max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl lowercase font-normal text-foreground/80">
            choose a cover
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="gallery" className="mt-2">
          <TabsList className="grid grid-cols-3 w-full bg-foreground/[0.04]">
            <TabsTrigger value="gallery" className="text-[11px] lowercase gap-1">
              <ImageIcon className="size-3" /> gallery
            </TabsTrigger>
            <TabsTrigger value="upload" className="text-[11px] lowercase gap-1">
              <Upload className="size-3" /> upload
            </TabsTrigger>
            <TabsTrigger value="ai" className="text-[11px] lowercase gap-1">
              <Sparkles className="size-3" /> ai
            </TabsTrigger>
          </TabsList>

          <TabsContent value="gallery" className="mt-3">
            <div className="grid grid-cols-2 gap-2">
              {GALLERY.map((g) => {
                const active = current === g.url;
                return (
                  <button
                    key={g.id}
                    onClick={() => pick(g.url)}
                    className={cn(
                      "relative aspect-[3/4] rounded-lg overflow-hidden ring-1 transition-all group",
                      active
                        ? "ring-accent ring-2"
                        : "ring-foreground/10 hover:ring-foreground/40",
                    )}
                  >
                    <img src={g.url} alt={g.label} className="absolute inset-0 size-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-transparent to-transparent" />
                    <span className="absolute bottom-1.5 left-2 text-[10px] text-background/95 lowercase drop-shadow">
                      {g.label}
                    </span>
                    {active && (
                      <span className="absolute top-1.5 right-1.5 size-5 rounded-full bg-accent text-background flex items-center justify-center">
                        <Check className="size-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {current && (
              <button
                onClick={() => pick(null)}
                className="mt-3 w-full text-[11px] text-foreground/65 hover:text-foreground/80 lowercase transition-colors"
              >
                remove cover · use gradient only
              </button>
            )}
          </TabsContent>

          <TabsContent value="upload" className="mt-3">
            <CoverUploadButton variant="dropzone" onUploaded={(url) => pick(url)} />
          </TabsContent>

          <TabsContent value="ai" className="mt-3 space-y-3">
            <p className="text-[11px] text-foreground/65 lowercase">
              Choose the story’s visual identity. Producer Studio inherits this style.
            </p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Cover visual style">
              {ART_STYLES.map((item) => <Button key={item.id} type="button" size="sm" variant={coverStyle === item.id ? "default" : "outline"} aria-pressed={coverStyle === item.id} onClick={() => item.pro && !isPro ? openStore() : setCoverStyle(item.id)} className="h-7 gap-1.5 px-2.5 text-[10px]">{item.label}{item.pro && <ProStyleBadge />}</Button>)}
            </div>
            {selectedProLocked && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-accent/30 bg-accent/5 px-3 py-2.5">
                <p className="text-[11px] leading-4 text-foreground/70"><strong className="font-medium text-foreground">{artStyleLabel(coverStyle)}</strong> is included with Pro.</p>
                <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={openStore}>Explore Pro</Button>
              </div>
            )}
            <textarea
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value.slice(0, 200))}
              placeholder="extra direction (optional)... e.g. rainy neon alley, lone swordsman, moody"
              rows={3}
              className="w-full bg-foreground/[0.02] outline-none text-[13px] placeholder:text-foreground/50 rounded-xl p-3 ring-1 ring-foreground/10 focus:ring-foreground/30 transition-colors resize-none"
            />

            {(preview || generating) && (
              <div className="relative mx-auto w-full max-w-[200px] aspect-[3/4] rounded-xl overflow-hidden bg-foreground/[0.04] ring-1 ring-foreground/10">
                {preview && (
                  <img
                    src={preview.dataUrl}
                    alt="ai cover preview"
                    className={cn(
                      "absolute inset-0 size-full object-cover transition-[filter] duration-500",
                      preview.isFinal ? "blur-0" : "blur-2xl scale-105",
                    )}
                  />
                )}
                {generating && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-background/80 backdrop-blur-sm text-[11px] text-foreground/70 lowercase">
                      <Loader2 className="size-3 animate-spin" />
                      drawing...
                    </div>
                  </div>
                )}
              </div>
            )}

            {preview?.isFinal && !generating ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => toast.info("regenerate is a pro feature — coming soon.")}
                  disabled={saving}
                  className="relative p-2.5 rounded-xl bg-foreground/[0.04] hover:bg-foreground/[0.08] text-foreground/55 text-[12px] lowercase inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40"
                >
                  <Lock className="size-3" />
                  regenerate
                  <span className="absolute -top-1.5 -right-1.5 text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-accent text-background font-medium">
                    pro
                  </span>
                </button>
                <button
                  onClick={useThis}
                  disabled={saving}
                  className="p-2.5 rounded-xl bg-foreground text-background text-[12px] lowercase inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
                  use this cover
                </button>
              </div>
            ) : (
              <button
                onClick={selectedProLocked ? openStore : generate}
                disabled={generating || (!selectedProLocked && !hasStoryContext)}
                className={cn(
                  "w-full p-2.5 rounded-xl text-[12px] lowercase inline-flex items-center justify-center gap-1.5 transition-colors",
                  (hasStoryContext || selectedProLocked) && !generating
                    ? "bg-foreground text-background hover:bg-foreground/85"
                    : "bg-foreground/10 text-foreground/40 cursor-not-allowed",
                )}
              >
                {generating ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Sparkles className="size-3.5" />
                )}
                {generating ? "generating..." : selectedProLocked ? "unlock this style with pro" : "generate cover"}
              </button>
            )}
            {!hasStoryContext && !generating && (
              <p className="text-[10px] text-foreground/60 lowercase italic text-center">
                add a title first, or write a description above.
              </p>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

