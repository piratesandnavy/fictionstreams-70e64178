import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle, Send, X } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useFsUi } from "./FsUiContext";
import { AuthorLink } from "./AuthorLink";
import { ReportButton } from "./ReportButton";
import type { Branch } from "@/lib/mock-story";
import {
  getPublicLounge,
  getMyLounge,
  postLoungeMessage,
  setLoungeReaction,
} from "@/lib/lounge.functions";
import { LOUNGE_EMOTIONS, loungeKey } from "@/lib/lounge";
import { supabase } from "@/integrations/supabase/client";

type Emotion = (typeof LOUNGE_EMOTIONS)[number]["kind"];
export function StoryLoungeDrawer({
  storyId,
  title,
  branches,
  open,
  branchId,
  onClose,
  onJump,
}: {
  storyId: string;
  title: string;
  branches: Branch[];
  open: boolean;
  branchId: string | null;
  onClose: () => void;
  onJump: (id: string) => void;
}) {
  const { user, openSignIn } = useFsUi();
  const client = useQueryClient();
  const readPublic = useServerFn(getPublicLounge);
  const readMine = useServerFn(getMyLounge);
  const send = useServerFn(postLoungeMessage);
  const react = useServerFn(setLoungeReaction);
  const [mode, setMode] = useState<"drop" | "all">("all");
  const [context, setContext] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [emotion, setEmotion] = useState<Emotion | null>(null);
  const [busy, setBusy] = useState(false);
  const [reacting, setReacting] = useState(false);
  const [live, setLive] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) {
      setContext(branchId);
      setMode(branchId ? "drop" : "all");
    }
  }, [open, branchId]);
  const filter = mode === "drop" ? context : null;
  const query = useInfiniteQuery({
    queryKey: [...loungeKey(storyId), user?.id ?? "guest", filter],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      (user ? readMine : readPublic)({ data: { storyId, branchId: filter, page: pageParam } }),
    getNextPageParam: (last, pages) => (pages.length * 50 < last.total ? pages.length : undefined),
    enabled: open,
    refetchInterval: open && !live ? 10000 : false,
  });
  useEffect(() => {
    if (!open || !user) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let subscribed = false;
    const invalidate = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        void client.invalidateQueries({ queryKey: loungeKey(storyId) });
      }, 150);
    };
    const channel = supabase
      .channel(`lounge:${storyId}`, { config: { private: true } })
      .on("broadcast", { event: "changed" }, invalidate)
      .subscribe((status) => {
        setLive(status === "SUBSCRIBED");
        if (status !== "SUBSCRIBED") return;
        const states = client.getQueriesData({ queryKey: loungeKey(storyId) });
        const stale = states.some(([key]) => {
          const state = client.getQueryState(key);
          return (
            state && state.fetchStatus !== "fetching" && Date.now() - state.dataUpdatedAt > 10000
          );
        });
        if (subscribed || stale) invalidate();
        subscribed = true;
      });
    return () => {
      clearTimeout(timer);
      setLive(false);
      void supabase.removeChannel(channel);
    };
  }, [open, user?.id, storyId, client]);
  const latest = query.data?.pages[0];
  const messages =
    query.data?.pages
      .flatMap((p) => p.messages)
      .slice()
      .reverse() ?? [];
  const latestId = latest?.messages[0]?.id;
  useEffect(() => {
    if (open) end.current?.scrollIntoView({ behavior: "auto" });
  }, [open, latestId, filter]);
  const active = branches.find((b) => b.id === context);
  const dropNumber = (id: string) => branches.findIndex((b) => b.id === id) + 1;
  async function post() {
    if (!user) {
      openSignIn();
      return;
    }
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      await send({ data: { storyId, branchId: context, text, emotion } });
      setText("");
      setEmotion(null);
      await client.invalidateQueries({ queryKey: loungeKey(storyId) });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't send your message");
    } finally {
      setBusy(false);
    }
  }
  async function toggleReaction(kind: Emotion, remove: boolean) {
    if (!user) {
      openSignIn();
      return;
    }
    if (!context || reacting) return;
    setReacting(true);
    try {
      await react({ data: { storyId, branchId: context, kind, remove } });
      await client.invalidateQueries({ queryKey: loungeKey(storyId) });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save your reaction");
    } finally {
      setReacting(false);
    }
  }
  return (
    <Sheet
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <SheetContent className="flex h-dvh w-[min(100%,460px)] max-w-none flex-col gap-0 p-0 sm:max-w-[460px] motion-reduce:animate-none">
        <div className="border-b border-border px-5 pb-4 pt-6">
          <SheetTitle className="flex items-center gap-2 font-serif text-2xl">
            <MessageCircle className="size-5 text-accent" />
            The Lounge
          </SheetTitle>
          <SheetDescription className="mt-1 truncate pr-8">{title}</SheetDescription>
          <div className="mt-4 flex gap-2">
            <Button
              size="sm"
              variant={mode === "drop" ? "default" : "outline"}
              disabled={!context}
              onClick={() => setMode("drop")}
            >
              This drop
            </Button>
            <Button
              size="sm"
              variant={mode === "all" ? "default" : "outline"}
              onClick={() => setMode("all")}
            >
              All story
            </Button>
            <span className="ml-auto self-center text-xs text-muted-foreground" role="status">
              {live ? "Live" : ""}
            </span>
          </div>
          {active && (
            <div className="mt-4">
              <p className="text-xs font-medium text-muted-foreground">
                Drop #{dropNumber(active.id)}
              </p>
              <p className="mt-1 line-clamp-3 font-serif text-base italic leading-relaxed">
                {active.text}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Drop reactions">
                {LOUNGE_EMOTIONS.map((e) => {
                  const tally = latest?.reactions.find(
                    (r) => r.branch_id === context && r.kind === e.kind,
                  );
                  return (
                    <Button
                      key={e.kind}
                      variant={tally?.mine ? "default" : "outline"}
                      size="sm"
                      className="h-8 gap-1 px-2 text-xs"
                      aria-pressed={!!tally?.mine}
                      disabled={reacting}
                      onClick={() => toggleReaction(e.kind, !!tally?.mine)}
                    >
                      {e.icon} {e.kind} <span className="tabular-nums">{tally?.total ?? 0}</span>
                    </Button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        <div
          className="min-h-0 flex-1 overflow-y-auto px-5 py-4"
          role="log"
          aria-label="Lounge messages"
          aria-live="polite"
        >
          {query.isPending && (
            <p className="text-sm text-muted-foreground">Loading conversation…</p>
          )}
          {query.isError && (
            <div className="space-y-2">
              <p className="text-sm text-destructive">Couldn't load the conversation.</p>
              <Button variant="outline" size="sm" onClick={() => query.refetch()}>
                Retry
              </Button>
            </div>
          )}
          {query.hasNextPage && (
            <Button
              variant="ghost"
              size="sm"
              className="mb-4 w-full"
              disabled={query.isFetchingNextPage}
              onClick={() => query.fetchNextPage()}
            >
              Earlier messages
            </Button>
          )}
          {!query.isPending && !query.isError && messages.length === 0 && (
            <p className="py-8 text-center font-serif text-lg text-muted-foreground">
              Be the first to join the conversation.
            </p>
          )}
          <div className="space-y-5">
            {messages.map((m) => (
              <div key={m.id}>
                <div className="flex items-center gap-2 text-xs">
                  <AuthorLink handle={m.handle} />
                  <time dateTime={m.createdAt} className="text-muted-foreground">
                    {formatDistanceToNow(new Date(m.createdAt), { addSuffix: true })}
                  </time>
                  {m.emotion && (
                    <span title={m.emotion}>
                      {LOUNGE_EMOTIONS.find((e) => e.kind === m.emotion)?.icon}
                    </span>
                  )}
                  <ReportButton targetType="lounge_message" targetId={m.id} className="ml-auto" />
                </div>
                {mode === "all" && m.branchId && (
                  <Button
                    variant="link"
                    className="h-auto p-0 text-xs text-muted-foreground"
                    onClick={() => {
                      if (m.branchId) onJump(m.branchId);
                    }}
                  >
                    Drop #{dropNumber(m.branchId)} ↗
                  </Button>
                )}
                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed">
                  {m.text}
                </p>
              </div>
            ))}
          </div>
          <div ref={end} />
        </div>
        <form
          className="shrink-0 space-y-3 border-t border-border bg-background px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
          onSubmit={(e) => {
            e.preventDefault();
            void post();
          }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <select
              aria-label="Message drop context"
              value={context ?? ""}
              onChange={(e) => {
                setContext(e.target.value || null);
                if (!e.target.value) setMode("all");
              }}
              className="min-w-0 flex-1 rounded border border-input bg-background px-2 py-1.5 text-xs"
            >
              <option value="">Whole story</option>
              {branches.map((b, i) => (
                <option key={b.id} value={b.id}>
                  Talking about Drop #{i + 1}
                </option>
              ))}
            </select>
            {context && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label="Clear drop context"
                onClick={() => {
                  setContext(null);
                  setMode("all");
                }}
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>
          <div className="flex gap-1" aria-label="Message emotion">
            {LOUNGE_EMOTIONS.map((e) => (
              <Button
                key={e.kind}
                type="button"
                variant={emotion === e.kind ? "secondary" : "ghost"}
                size="icon"
                className="size-8"
                title={`Attach ${e.kind}`}
                aria-label={`Attach ${e.kind}`}
                aria-pressed={emotion === e.kind}
                onClick={() => setEmotion(emotion === e.kind ? null : e.kind)}
              >
                {e.icon}
              </Button>
            ))}
          </div>
          <div className="flex items-end gap-2">
            <Textarea
              aria-label="Lounge message"
              placeholder="Join the conversation…"
              maxLength={1000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="min-h-20 max-h-40 resize-none field-sizing-content"
            />
            <Button
              type="submit"
              size="icon"
              aria-label="Send message"
              disabled={busy || !text.trim()}
            >
              <Send className="size-4" />
            </Button>
          </div>
          {!user && (
            <Button
              type="button"
              variant="link"
              className="h-auto p-0 text-xs"
              onClick={openSignIn}
            >
              Sign in to join The Lounge
            </Button>
          )}
        </form>
      </SheetContent>
    </Sheet>
  );
}
