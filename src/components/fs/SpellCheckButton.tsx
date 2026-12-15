import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, SpellCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useFsUi } from "@/components/fs/FsUiContext";
import { spellCheckFn } from "@/lib/spell-check.functions";
import { SPELL_CHECK_COST } from "@/lib/spell-check";
import { cn } from "@/lib/utils";

export function SpellCheckButton({ text, setText, compact = false }: { text: string; setText: (value: string) => void; compact?: boolean }) {
  const { user, openSignIn } = useFsUi();
  const qc = useQueryClient();
  const check = useServerFn(spellCheckFn);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!user) return openSignIn();
    if (busy || !text.trim()) return;
    const original = text;
    setBusy(true);
    try {
      const result = await check({ data: { text: original } });
      if (!result.text) return void toast.error(result.error ?? "couldn’t check spelling.");
      void qc.invalidateQueries({ queryKey: ["wallet"] });
      if (result.text === original.trim()) return void toast.success(`no spelling fixes needed · ${SPELL_CHECK_COST}★`);
      setText(result.text);
      toast.success(`spelling fixed · ${SPELL_CHECK_COST}★`, { action: { label: "Undo", onClick: () => setText(original) } });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button type="button" variant="outline" onClick={run} disabled={busy || !text.trim()} className={cn("rounded-full text-foreground border-border", compact ? "h-6 shrink-0 gap-1 px-2 text-[11px] [&_svg]:size-3" : "w-full min-w-0 h-9 px-2.5 text-xs")}>
      {busy ? <Loader2 className={cn("animate-spin", compact ? "size-3" : "size-4")} /> : <SpellCheck className={compact ? "size-3" : "size-4"} />} Spell Check
      <span className="text-muted-foreground tabular-nums">{SPELL_CHECK_COST}★</span>
    </Button>
  );
}
