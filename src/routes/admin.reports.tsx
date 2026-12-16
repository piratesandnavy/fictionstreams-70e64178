import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useFsUi } from "@/components/fs/FsUiContext";
import { listReportsFn, resolveReportFn } from "@/lib/reports.functions";
import { REPORT_REASONS, type ReportTarget } from "@/lib/moderation";

export const Route = createFileRoute("/admin/reports")({
  head: () => ({ meta: [{ title: "Reports | Fiction Streams" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Reports,
});

const KIND: Record<ReportTarget, string> = { branch: "Written drop", visual: "Visual", lounge_message: "Lounge message" };
const reasonLabel = (id: string) => REPORT_REASONS.find((r) => r.id === id)?.label ?? id;

function Reports() {
  const { user, authReady, openSignIn } = useFsUi();
  const qc = useQueryClient();
  const list = useServerFn(listReportsFn);
  const resolve = useServerFn(resolveReportFn);
  const reports = useQuery({ queryKey: ["admin-reports", user?.id], queryFn: () => list(), enabled: !!user, retry: false });
  const act = useMutation({
    mutationFn: (v: { targetType: ReportTarget; targetId: string; action: "remove" | "dismiss" }) => resolve({ data: v }),
    onSuccess: (_, v) => { toast.success(v.action === "remove" ? "Removed" : "Reports dismissed"); void qc.invalidateQueries({ queryKey: ["admin-reports"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <main className="mx-auto min-h-screen max-w-[780px] bg-background px-6 py-10 text-foreground">
      <Link to="/" className="text-xs text-foreground/60 underline underline-offset-2">← Back to stories</Link>
      <h1 className="mt-4 font-serif text-4xl">Reports</h1>
      <p className="mt-1 text-sm text-muted-foreground">Open reports from readers, most-reported first.</p>
      {!authReady ? null : !user ? (
        <Button className="mt-6" onClick={openSignIn}>Sign in</Button>
      ) : reports.isPending ? (
        <p className="mt-6 text-sm text-muted-foreground">Loading…</p>
      ) : reports.isError ? (
        <p className="mt-6 text-sm text-muted-foreground">This page is only available to moderators.</p>
      ) : reports.data.length === 0 ? (
        <p className="mt-6 font-serif text-xl text-muted-foreground">Nothing to review.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {reports.data.map((g) => (
            <li key={`${g.targetType}:${g.targetId}`} data-testid="report-row" className="space-y-3 rounded-2xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-foreground/70">
                <span className="rounded-full bg-foreground px-2 py-0.5 font-semibold text-background">{g.count} {g.count === 1 ? "report" : "reports"}</span>
                <span>{KIND[g.targetType]}</span>
                {g.author && <span>by {g.author}</span>}
                <Link to="/s/$storyId" params={{ storyId: g.storyId }} className="underline underline-offset-2">{g.storyTitle}</Link>
                {g.hidden && <span className="rounded-full bg-kn-coral px-2 py-0.5 text-white">Hidden for now</span>}
              </div>
              {g.media.length > 0 && (
                <div className="flex gap-2 overflow-x-auto">
                  {g.media.map((m) => m.kind === "video"
                    ? <video key={m.url} src={m.url} controls playsInline preload="none" className="h-48 rounded-lg bg-foreground" />
                    : <img key={m.url} src={m.url} alt="Reported visual" loading="lazy" className="h-48 rounded-lg object-cover" />)}
                </div>
              )}
              <p className="whitespace-pre-wrap break-words font-book text-[15px] leading-relaxed">{g.text}</p>
              <p className="text-xs text-foreground/70">{g.reasons.map(reasonLabel).join(" · ")}</p>
              {g.notes.map((n, i) => <p key={i} className="border-l-2 border-border pl-3 text-xs italic text-foreground/70">{n}</p>)}
              <div className="flex gap-2">
                <Button size="sm" variant="destructive" disabled={act.isPending} onClick={() => act.mutate({ targetType: g.targetType, targetId: g.targetId, action: "remove" })}>Remove</Button>
                <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => act.mutate({ targetType: g.targetType, targetId: g.targetId, action: "dismiss" })}>Keep it</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
