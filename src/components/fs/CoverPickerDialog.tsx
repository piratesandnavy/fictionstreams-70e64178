import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Sparkles, Upload, ImageIcon, Check } from "lucide-react";
import leather from "@/assets/covers/templates/leather.jpg.asset.json";
import linen from "@/assets/covers/templates/linen.jpg.asset.json";
import paper from "@/assets/covers/templates/paper.jpg.asset.json";
import noir from "@/assets/covers/templates/noir.jpg.asset.json";
import velvet from "@/assets/covers/templates/velvet.jpg.asset.json";
import gilded from "@/assets/covers/templates/gilded.jpg.asset.json";
import marble from "@/assets/covers/templates/marble.jpg.asset.json";
import nebula from "@/assets/covers/templates/nebula.jpg.asset.json";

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
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  current: string | null;
  onPick: (url: string | null) => void;
}) {
  const [aiPrompt, setAiPrompt] = useState("");

  const pick = (url: string | null) => {
    onPick(url);
    onOpenChange(false);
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
            <div className="rounded-xl ring-1 ring-dashed ring-foreground/15 p-8 text-center bg-foreground/[0.02] space-y-2">
              <Upload className="size-5 mx-auto text-foreground/30" />
              <p className="text-[12px] text-foreground/55 lowercase">
                upload your own cover
              </p>
              <p className="text-[10px] text-foreground/35 lowercase italic">
                coming soon — pick from the gallery for now.
              </p>
            </div>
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
