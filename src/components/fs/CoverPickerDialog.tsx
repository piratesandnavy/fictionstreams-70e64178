import { useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Sparkles, Upload, ImageIcon, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import beforeStatic from "@/assets/covers/before-static.jpg.asset.json";
import longQuiet from "@/assets/covers/long-quiet.jpg.asset.json";
import lowOrbit from "@/assets/covers/low-orbit.jpg.asset.json";
import neonDrift from "@/assets/covers/neon-drift.jpg.asset.json";
import saltwater from "@/assets/covers/saltwater.jpg.asset.json";

const GALLERY: { id: string; label: string; url: string }[] = [
  { id: "long-quiet", label: "the long quiet", url: longQuiet.url },
  { id: "neon-drift", label: "neon drift", url: neonDrift.url },
  { id: "low-orbit", label: "low orbit", url: lowOrbit.url },
  { id: "saltwater", label: "saltwater", url: saltwater.url },
  { id: "before-static", label: "before static", url: beforeStatic.url },
];

const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

export function CoverPickerDialog({
  open,
  onOpenChange,
  current,
  onPick,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  current: string | null;
  onPick: (url: string | null) => void;
}) {
  const [aiPrompt, setAiPrompt] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pick = (url: string | null) => {
    onPick(url);
    onOpenChange(false);
  };

  const handleFile = async (file: File) => {
    if (!ACCEPTED.includes(file.type)) {
      toast.error("png, jpeg, or webp only");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("max 5 mb");
      return;
    }
    setUploading(true);
    try {
      const { data: userRes, error: userErr } = await supabase.auth.getUser();
      if (userErr || !userRes.user) {
        toast.error("sign in to upload");
        return;
      }
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${userRes.user.id}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("story-covers")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) {
        toast.error(upErr.message || "upload failed");
        return;
      }
      const { data } = supabase.storage.from("story-covers").getPublicUrl(path);
      pick(data.publicUrl);
    } finally {
      setUploading(false);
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
                className="mt-3 w-full text-[11px] text-foreground/45 hover:text-foreground/80 lowercase transition-colors"
              >
                remove cover · use gradient only
              </button>
            )}
          </TabsContent>

          <TabsContent value="upload" className="mt-3">
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED.join(",")}
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => !uploading && fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const f = e.dataTransfer.files?.[0];
                if (f) void handleFile(f);
              }}
              disabled={uploading}
              className={cn(
                "w-full rounded-xl ring-1 ring-dashed p-8 text-center bg-foreground/[0.02] space-y-2 transition-colors",
                dragOver ? "ring-accent bg-accent/5" : "ring-foreground/15 hover:ring-foreground/30",
                uploading && "opacity-60 cursor-wait",
              )}
            >
              {uploading ? (
                <Loader2 className="size-5 mx-auto text-foreground/50 animate-spin" />
              ) : (
                <Upload className="size-5 mx-auto text-foreground/30" />
              )}
              <p className="text-[12px] text-foreground/55 lowercase">
                {uploading ? "uploading…" : "tap or drop an image"}
              </p>
              <p className="text-[10px] text-foreground/35 lowercase italic">
                png · jpeg · webp · up to 5 mb
              </p>
            </button>
          </TabsContent>


          <TabsContent value="ai" className="mt-3 space-y-2">
            <textarea
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value.slice(0, 200))}
              placeholder="describe the cover... e.g. a foggy harbor at dusk, distant lights, painterly"
              rows={3}
              className="w-full bg-foreground/[0.02] outline-none text-[13px] placeholder:text-foreground/30 rounded-xl p-3 ring-1 ring-foreground/10 focus:ring-foreground/30 transition-colors resize-none"
            />
            <button
              disabled
              className="w-full p-2.5 rounded-xl bg-foreground/10 text-foreground/40 text-[12px] lowercase cursor-not-allowed inline-flex items-center justify-center gap-1.5"
            >
              <Sparkles className="size-3.5" />
              generate · coming soon
            </button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
