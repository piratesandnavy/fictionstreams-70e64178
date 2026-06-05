import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useFsUi } from "./FsUiContext";

const ROWS: { keys: string[]; label: string }[] = [
  { keys: ["j"], label: "next chapter break" },
  { keys: ["k"], label: "previous chapter break" },
  { keys: ["r"], label: "toggle reader settings" },
  { keys: ["+"], label: "increase type size" },
  { keys: ["-"], label: "decrease type size" },
  { keys: ["/"], label: "open search" },
  { keys: ["?"], label: "show this keymap" },
  { keys: ["esc"], label: "close" },
];

export function KeymapOverlay() {
  const { keymapOpen, closeKeymap } = useFsUi();
  return (
    <Dialog open={keymapOpen} onOpenChange={(o) => !o && closeKeymap()}>
      <DialogContent className="bg-background border-foreground/10 sm:max-w-[360px] rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl lowercase font-normal text-foreground/80">
            keyboard
          </DialogTitle>
        </DialogHeader>
        <div className="mt-2 space-y-1">
          {ROWS.map((r) => (
            <div key={r.label} className="flex items-center justify-between py-1.5">
              <span className="text-[13px] text-foreground/65 lowercase">{r.label}</span>
              <div className="flex items-center gap-1">
                {r.keys.map((k) => (
                  <kbd
                    key={k}
                    className="px-1.5 py-0.5 text-[11px] font-mono lowercase ring-1 ring-foreground/15 rounded text-foreground/70 bg-foreground/[0.02]"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
