import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useFsUi } from "./FsUiContext";
import { upsertMyProfile } from "@/lib/profile.functions";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, AtSign } from "lucide-react";
import { toast } from "sonner";

export function ClaimHandleDialog() {
  const { claimHandleOpen, closeClaimHandle, user, signIn } = useFsUi();
  const upsert = useServerFn(upsertMyProfile);
  const initial = (user?.handle ?? "").replace(/^@/, "");
  const [value, setValue] = useState(initial);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = value.trim().toLowerCase().replace(/^@/, "");
    if (!/^[a-z0-9_]{2,32}$/.test(cleaned)) {
      toast.error("2–32 lowercase letters, numbers, or underscores");
      return;
    }
    setLoading(true);
    try {
      await upsert({ data: { handle: cleaned } });
      signIn(`@${cleaned}`, user?.hue ?? "bg-amber-200");
      toast.success(`welcome, @${cleaned}.`);
      closeClaimHandle();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "couldn't save handle");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={claimHandleOpen} onOpenChange={(o) => !o && closeClaimHandle()}>
      <DialogContent className="bg-background border-foreground/10 sm:max-w-[380px] rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl lowercase font-normal">
            claim your handle
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3 mt-1">
          <p className="text-[12px] text-foreground/50 lowercase">
            this is how readers find you. you can change it later in your profile.
          </p>
          <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl ring-1 ring-foreground/10 focus-within:ring-foreground/40 transition-colors bg-foreground/[0.02]">
            <AtSign className="size-4 text-foreground/40" />
            <input
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="yourname"
              maxLength={32}
              className="flex-1 bg-transparent outline-none text-sm placeholder:text-foreground/30 lowercase"
            />
          </div>
          <button
            type="submit"
            disabled={loading || value.trim().length < 2}
            className="w-full p-3 rounded-xl bg-foreground text-background hover:bg-foreground/90 disabled:opacity-40 transition-colors text-sm font-medium inline-flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="size-4 animate-spin" />}
            save handle
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
