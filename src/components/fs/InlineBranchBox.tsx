import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { editFreshBranchFn, proposeBranchFn } from "@/lib/story.functions";
import { BRANCH_EDIT_WINDOW_MS, QUICK_BRANCH_MAX, branchEditMsLeft } from "@/lib/branch-grace";
import { useFsUi } from "./FsUiContext";

export function InlineBranchBox({ storyId, parentId, onDone }: { storyId: string; parentId: string; onDone: () => void }) {
  const { user, openSignIn } = useFsUi();
  const qc = useQueryClient();
  const propose = useServerFn(proposeBranchFn);
  const edit = useServerFn(editFreshBranchFn);
  const [text, setText] = useState("");
  const [posted, setPosted] = useState<{ id: string; at: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!posted) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [posted]);

  const refresh = () => qc.invalidateQueries({ queryKey: ["story", storyId] });
  const postMut = useMutation({
    mutationFn: () => propose({ data: { storyId, text: text.trim(), parentBranchId: parentId } }),
    onSuccess: (res) => {
      setPosted({ id: res.id, at: Date.now() });
      setNow(Date.now());
      void refresh();
      toast.success("your branch is live in the pool");
      requestAnimationFrame(() => document.getElementById("pending")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const editMut = useMutation({
    mutationFn: () => edit({ data: { branchId: posted!.id, text: text.trim() } }),
    onSuccess: () => { setEditing(false); void refresh(); toast.success("branch updated"); },
    onError: (e: Error) => { setEditing(false); setPosted((p) => p && { ...p, at: 0 }); toast.error(e.message); },
  });

  if (!user) {
    return (
      <button type="button" onClick={openSignIn} className="mt-3 block w-full rounded-xl bg-foreground/[0.04] py-3 text-[12px] lowercase text-foreground/60 ring-1 ring-foreground/10">
        sign in to add a branch
      </button>
    );
  }

  const left = posted ? branchEditMsLeft(posted.at, now) : 0;
  const locked = !!posted && left <= 0;
  const trimmed = text.trim();
  const counter = (
    <span className={`text-[10px] tabular-nums ${text.length > QUICK_BRANCH_MAX ? "text-destructive" : "text-foreground/35"}`}>
      {text.length}/{QUICK_BRANCH_MAX}
    </span>
  );

  if (posted && !editing) {
    return (
      <span className="mt-3 block rounded-xl bg-foreground/[0.03] p-3 ring-1 ring-foreground/10">
        <span className="block text-[13px] leading-relaxed text-foreground/80">{trimmed}</span>
        <span className="mt-2 flex items-center justify-between gap-2 text-[11px] lowercase">
          {locked ? (
            <span className="text-foreground/40">live in the pool · locked</span>
          ) : (
            <span className="text-accent-foreground/80 tabular-nums">live · editing open {Math.floor(left / 60000)}:{String(Math.ceil((left % 60000) / 1000) % 60).padStart(2, "0")}</span>
          )}
          {locked ? (
            <button type="button" onClick={onDone} className="text-foreground/50 hover:text-foreground">done</button>
          ) : (
            <button type="button" onClick={() => setEditing(true)} className="rounded-full px-3 py-1 ring-1 ring-foreground/20 text-foreground/80">edit</button>
          )}
        </span>
      </span>
    );
  }

  const busy = postMut.isPending || editMut.isPending;
  const invalid = !trimmed || text.length > QUICK_BRANCH_MAX;
  return (
    <span className="mt-3 block rounded-xl bg-foreground/[0.03] p-3 ring-1 ring-foreground/10">
      <textarea
        autoFocus
        aria-label="write your branch"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !invalid && !busy) (editing ? editMut : postMut).mutate();
        }}
        rows={3}
        placeholder={`write the next drop… (up to ${QUICK_BRANCH_MAX} characters)`}
        className="block w-full resize-none bg-transparent font-serif text-[15px] leading-relaxed text-foreground outline-hidden placeholder:text-foreground/30"
      />
      <span className="mt-2 flex items-center justify-between gap-2">
        {counter}
        <span className="flex items-center gap-2">
          {!editing && <button type="button" onClick={onDone} className="text-[11px] lowercase text-foreground/45">cancel</button>}
          <button
            type="button"
            disabled={invalid || busy}
            onClick={() => (editing ? editMut : postMut).mutate()}
            className="rounded-full bg-foreground px-4 py-1.5 text-[11px] lowercase text-background disabled:opacity-40"
          >
            {busy ? "posting…" : editing ? "save edit" : "post branch"}
          </button>
        </span>
      </span>
      {!editing && <span className="mt-2 block text-[10px] lowercase text-foreground/35">you'll have {BRANCH_EDIT_WINDOW_MS / 1000} seconds to fix typos once it's live.</span>}
    </span>
  );
}
