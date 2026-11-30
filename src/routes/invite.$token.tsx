import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { acceptInvitationFn, getInvitationByTokenFn } from "@/lib/collaborators.functions";
import { useFsUi } from "@/components/fs/FsUiContext";
import { BackButton } from "@/components/fs/BackButton";
import { Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/invite/$token")({
  head: () => ({ meta: [
    { title: "co-author invite — fictionstreams" },
    { name: "description", content: "Join a collaborative story as a co-author on fictionstreams." },
    { property: "og:title", content: "co-author invite — fictionstreams" },
    { property: "og:description", content: "Join a collaborative story as a co-author on fictionstreams." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: InviteRoute,
});

function InviteRoute() {
  const { token } = Route.useParams();
  const navigate = useNavigate();
  const { user, openSignIn } = useFsUi();
  const getInv = useServerFn(getInvitationByTokenFn);
  const accept = useServerFn(acceptInvitationFn);

  const q = useQuery({
    queryKey: ["invitation", token],
    queryFn: () => getInv({ data: { token } }),
  });

  const acceptMut = useMutation({
    mutationFn: () => accept({ data: { token } }),
    onSuccess: (res) => {
      toast.success("you're now a co-author.");
      navigate({ to: "/s/$storyId/read", params: { storyId: res.storyId } });
    },
    onError: (e: Error) => toast.error(e.message.toLowerCase()),
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 bg-background/85 backdrop-blur-sm">
        <div className="max-w-[520px] mx-auto px-6 py-3 flex items-center gap-3">
          <BackButton fallback={{ to: "/" }} label="back" />
          <span className="font-serif text-sm lowercase text-foreground/60">co-author invite</span>
        </div>
      </header>

      <main className="max-w-[520px] mx-auto px-6 py-10">
        {q.isLoading && (
          <div className="flex items-center gap-2 text-foreground/60 text-[12px] lowercase">
            <Loader2 className="size-3 animate-spin" /> loading invite…
          </div>
        )}
        {q.data && !q.data.found && (
          <p className="text-[14px] text-foreground/70 lowercase">this invite link is invalid.</p>
        )}
        {q.data?.found && (
          <div className="space-y-6">
            <div className="flex gap-4">
              <div
                className={cn(
                  "shrink-0 w-20 h-28 rounded-md overflow-hidden ring-1 ring-foreground/10 bg-gradient-to-br from-stone-300/50 via-neutral-200/40 to-zinc-200/40 relative",
                )}
              >
                {q.data.story?.coverUrl && (
                  <img
                    src={q.data.story.coverUrl}
                    alt=""
                    className="absolute inset-0 size-full object-cover"
                  />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[10px] tracking-widest uppercase text-foreground/45">
                  {q.data.inviterHandle} invited you
                </div>
                <h1 className="font-serif text-2xl lowercase leading-tight mt-1">
                  {q.data.story?.title ?? "this story"}
                </h1>
                {q.data.story?.tagline && (
                  <p className="font-serif italic text-[14px] text-foreground/65 mt-1.5">
                    {q.data.story.tagline}
                  </p>
                )}
                <div className="text-[11px] text-foreground/55 lowercase mt-2">
                  role: {q.data.role.replace("_", "-")}
                </div>
              </div>
            </div>

            {q.data.status !== "pending" && (
              <div className="p-3 rounded-xl bg-foreground/[0.04] text-[12px] text-foreground/70 lowercase">
                this invitation is {q.data.status}.
              </div>
            )}

            {q.data.status === "pending" && (
              <div className="flex flex-col items-start gap-3">
                {!user ? (
                  <button
                    onClick={() => openSignIn()}
                    className="px-5 py-2.5 rounded-full bg-foreground text-background text-[12px] lowercase font-medium"
                  >
                    sign in to accept
                  </button>
                ) : (
                  <button
                    onClick={() => acceptMut.mutate()}
                    disabled={acceptMut.isPending}
                    className="px-5 py-2.5 rounded-full bg-foreground text-background text-[12px] lowercase font-medium inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {acceptMut.isPending ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Check className="size-3.5" />
                    )}
                    accept invitation
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
