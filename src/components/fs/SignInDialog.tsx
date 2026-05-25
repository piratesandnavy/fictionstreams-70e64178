import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useFsUi } from "./FsUiContext";
import { contributors } from "@/lib/mock-story";
import { cn } from "@/lib/utils";

const QUICK_HANDLES = ["@mira", "@nyx", "@ghost_"];

export function SignInDialog() {
  const { signInOpen, closeSignIn, signIn } = useFsUi();

  const pick = (handle: string) => {
    const c = contributors.find((c) => c.handle === handle);
    signIn(handle, c?.hue ?? "bg-amber-200");
    closeSignIn();
  };

  return (
    <Dialog open={signInOpen} onOpenChange={(o) => !o && closeSignIn()}>
      <DialogContent className="bg-background border-foreground/10 sm:max-w-[380px] rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl lowercase font-normal">
            who's reading?
          </DialogTitle>
        </DialogHeader>
        <p className="text-[12px] text-foreground/50 lowercase">
          pick an identity for the prototype. real auth comes later.
        </p>
        <div className="space-y-2 mt-2">
          {QUICK_HANDLES.map((h) => {
            const c = contributors.find((x) => x.handle === h)!;
            return (
              <button
                key={h}
                onClick={() => pick(h)}
                className="w-full flex items-center gap-3 p-3 rounded-xl ring-1 ring-foreground/5 hover:bg-foreground/[0.03] transition-colors text-left"
              >
                <div className={cn("size-8 rounded-full outline-1 -outline-offset-1 outline-black/5 shrink-0", c.hue)} />
                <div className="min-w-0">
                  <div className="font-serif text-base lowercase">{c.handle}</div>
                  <div className="text-[11px] text-foreground/50 lowercase truncate">{c.bio}</div>
                </div>
              </button>
            );
          })}
          <button
            onClick={() => pick("@you")}
            className="w-full flex items-center gap-3 p-3 rounded-xl ring-1 ring-dashed ring-foreground/15 hover:bg-foreground/[0.03] transition-colors text-left"
          >
            <div className="size-8 rounded-full bg-foreground/10 shrink-0" />
            <div className="min-w-0">
              <div className="font-serif text-base lowercase">@you</div>
              <div className="text-[11px] text-foreground/50 lowercase">start fresh.</div>
            </div>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
