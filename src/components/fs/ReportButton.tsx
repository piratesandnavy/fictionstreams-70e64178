import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useFsUi } from "./FsUiContext";
import { reportContentFn } from "@/lib/reports.functions";
import { REPORT_REASONS, type ReportTarget } from "@/lib/moderation";
import { cn } from "@/lib/utils";

type Reason = (typeof REPORT_REASONS)[number]["id"];
const NOUN: Record<ReportTarget, string> = { branch: "drop", visual: "visual", lounge_message: "message" };

/** Quiet flag that lets a signed-in reader report one drop, visual or Lounge message. */
export function ReportButton({ targetType, targetId, label = false, className }: { targetType: ReportTarget; targetId: string; label?: boolean; className?: string }) {
  const { user, openSignIn } = useFsUi();
  const report = useServerFn(reportContentFn);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Reason | null>(null);
  const [note, setNote] = useState("");
  const send = useMutation({
    mutationFn: (picked: Reason) => report({ data: { targetType, targetId, reason: picked, note: note.trim() || undefined } }),
    onSuccess: (r) => {
      setOpen(false); setReason(null); setNote("");
      toast.success(r.duplicate ? "You already reported this — it's in the review queue." : r.hidden ? "Thanks. It's hidden while we review it." : "Thanks. We'll review it.");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <>
      <Button
        type="button" variant="ghost" data-beat-action="report" data-testid="report-button"
        aria-label={`Report this ${NOUN[targetType]}`} title={`Report this ${NOUN[targetType]}`}
        onClick={(e) => { e.stopPropagation(); if (user) setOpen(true); else openSignIn(); }}
        className={cn("h-6 shrink-0 gap-1 rounded-full px-2 py-0 text-[10px] font-normal leading-none text-foreground/45 hover:text-foreground/80 [&_svg]:size-3", className)}
      >
        <Flag /> {label && <span>report</span>}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm" onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Report this {NOUN[targetType]}</DialogTitle>
            <DialogDescription>What's wrong with it? Reports are private.</DialogDescription>
          </DialogHeader>
          <div role="radiogroup" aria-label="Reason" className="flex flex-wrap gap-2">
            {REPORT_REASONS.map((r) => (
              <button
                key={r.id} type="button" role="radio" aria-checked={reason === r.id} onClick={() => setReason(r.id)}
                className={cn("rounded-full border px-3 py-1.5 text-xs transition-colors", reason === r.id ? "border-foreground bg-foreground text-background" : "border-border text-foreground/80 hover:border-foreground/40")}
              >
                {r.label}
              </button>
            ))}
          </div>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} placeholder="Add a note (optional)" aria-label="Note" className="text-sm" />
          <DialogFooter>
            <Button type="button" disabled={!reason || send.isPending} onClick={() => reason && send.mutate(reason)} className="w-full">
              {send.isPending ? "Sending…" : "Send report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
