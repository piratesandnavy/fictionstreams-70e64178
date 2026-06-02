import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getAuthorProfileFn } from "@/lib/author.functions";
import { useFsUi } from "@/components/fs/FsUiContext";
import { useWallet } from "@/lib/use-wallet";
import { ChevronLeft, Pencil, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { upsertMyProfile } from "@/lib/profile.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/u/$handle")({
  head: ({ params }) => ({
    meta: [
      { title: `@${params.handle} — fictionstreams` },
      { name: "description", content: `profile of @${params.handle}` },
    ],
  }),
  component: ProfileRoute,
});

type TabId = "written" | "staked" | "activity";

const TABS: { id: TabId; label: string }[] = [
  { id: "written", label: "written" },
  { id: "staked", label: "staked-in" },
  { id: "activity", label: "activity" },
];

function ProfileRoute() {
  const { handle } = Route.useParams();
  const fullHandle = `@${handle.toLowerCase()}`;
  const fetchAuthor = useServerFn(getAuthorProfileFn);
  const upsert = useServerFn(upsertMyProfile);
  const router = useRouter();

  const { user, isFollowing, toggleFollow } = useFsUi();
  const { ledger } = useWallet();

  const { data: author, isLoading } = useQuery({
    queryKey: ["author", fullHandle],
    queryFn: () => fetchAuthor({ data: { handle: fullHandle } }),
  });

  const isOwn = user?.handle === fullHandle;
  const following = author ? isFollowing(author.handle) : false;
  const [bio, setBio] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [tab, setTab] = useState<TabId>("written");

  // for the *own* profile only — real staked-in rows from the wallet ledger
  const stakedRows = useMemo(() => {
    if (!isOwn) return [];
    const byStory = new Map<string, { storyId: string; total: number; rows: typeof ledger }>();
    ledger.forEach((r) => {
      if (!r.storyId) return;
      const cur = byStory.get(r.storyId) ?? { storyId: r.storyId, total: 0, rows: [] };
      cur.total += r.amount;
      cur.rows.push(r);
      byStory.set(r.storyId, cur);
    });
    return Array.from(byStory.values());
  }, [isOwn, ledger]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-[12px] text-foreground/40 lowercase">
        loading…
      </div>
    );
  }

  if (!author) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-center px-6">
        <p className="font-serif text-2xl lowercase">no such reader.</p>
        <Link to="/" className="mt-4 text-[12px] text-foreground/50 hover:text-foreground lowercase">
          back to discovery →
        </Link>
      </div>
    );
  }

  const displayBio = bio || author.bio || "";

  const saveBio = async () => {
    try {
      await upsert({ data: { bio: displayBio } });
      setEditOpen(false);
      router.invalidate();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "couldn't save");
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 bg-background/85 backdrop-blur-sm">
        <div className="max-w-[480px] mx-auto px-6 py-3 flex items-center gap-2">
          <Link
            to="/"
            className="p-1 -ml-1 rounded-full hover:bg-foreground/5 text-foreground/50 hover:text-foreground transition-colors"
          >
            <ChevronLeft className="size-4" />
          </Link>
          <span className="text-[11px] text-foreground/50 lowercase">profile</span>
        </div>
      </header>

      <main className="max-w-[480px] mx-auto px-6 pt-6 pb-20">
        <div className="flex items-start gap-4">
          <div className={cn("size-16 rounded-full outline-1 -outline-offset-1 outline-black/5 shrink-0", author.hue)} />
          <div className="flex-1 min-w-0">
            <div className="font-serif text-3xl lowercase">{author.handle}</div>
            <p className="text-[13px] text-foreground/55 lowercase mt-1 leading-snug">{displayBio}</p>
            <p className="text-[10px] text-foreground/35 lowercase mt-1.5">
              {author.stories.length} stor{author.stories.length === 1 ? "y" : "ies"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 mt-5">
          {isOwn ? (
            <button
              onClick={() => {
                setBio(author.bio ?? "");
                setEditOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] lowercase ring-1 ring-foreground/15 hover:ring-foreground/30 transition-colors"
            >
              <Pencil className="size-3" />
              edit bio
            </button>
          ) : (
            <button
              onClick={() => toggleFollow(author.handle)}
              className={cn(
                "px-3 py-1.5 rounded-full text-[11px] lowercase ring-1 transition-colors",
                following
                  ? "ring-accent/40 bg-accent/10 text-foreground"
                  : "ring-foreground/15 hover:ring-foreground/30",
              )}
            >
              {following ? "backing" : "back"}
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 mt-8 pt-6 border-t border-foreground/5">
          <Stat label="accepted" value={String(author.accepted)} />
          <Stat label="earned ★" value={author.earnedDisplay} />
          <Stat label="win rate" value={`${author.winRate}%`} />
        </div>

        <div className="flex gap-1.5 mt-8 border-b border-foreground/5">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "px-3 py-2 text-[11px] lowercase transition-colors -mb-px border-b",
                tab === t.id
                  ? "text-foreground border-foreground"
                  : "text-foreground/45 border-transparent hover:text-foreground/75",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <section className="mt-5">
          {tab === "written" && (
            author.recent.length === 0 ? (
              <Empty>no canon yet. keep writing.</Empty>
            ) : (
              <div className="space-y-2">
                {author.recent.map((r) => (
                  <Link
                    key={r.id}
                    to="/s/$storyId"
                    params={{ storyId: r.storyId }}
                    className="block p-4 rounded-xl ring-1 ring-foreground/5 bg-foreground/[0.015] hover:ring-foreground/15 transition-colors"
                  >
                    <p className="font-serif text-base leading-snug text-foreground/85">{r.text}</p>
                  </Link>
                ))}
              </div>
            )
          )}
          {tab === "staked" && (
            isOwn ? (
              stakedRows.length === 0 ? (
                <Empty>you haven't staked into a live round yet.</Empty>
              ) : (
                <div className="space-y-2">
                  {stakedRows.map((g) => {
                    const active = g.rows.filter((r) => r.status === "active").length;
                    return (
                      <Link
                        key={g.storyId}
                        to="/s/$storyId"
                        params={{ storyId: g.storyId }}
                        className="block p-4 rounded-xl ring-1 ring-foreground/5 bg-foreground/[0.015] hover:ring-foreground/15 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="font-serif text-base lowercase truncate">{g.storyId}</div>
                            <div className="text-[11px] text-foreground/45 lowercase mt-0.5">
                              {g.rows.length} beat{g.rows.length === 1 ? "" : "s"} · {active} live
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-serif text-lg tabular-nums">{g.total}</div>
                            <div className="text-[10px] text-foreground/40 lowercase">★ total</div>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )
            ) : (
              <Empty>private — only visible to {author.handle}.</Empty>
            )
          )}

          {isOwn && tab === "written" && (
            <div className="mt-8 pt-6 border-t border-foreground/5">
              <div className="flex items-center justify-between mb-3">
                <div className="text-[10px] tracking-widest text-foreground/30 uppercase flex items-center gap-1.5">
                  <Wrench className="size-3" /> your stories
                </div>
                <Link
                  to="/create"
                  className="text-[10px] text-accent hover:opacity-80 lowercase inline-flex items-center gap-1"
                >
                  + new story
                </Link>
              </div>
              {author.stories.length > 0 ? (
                <div className="space-y-2">
                  {author.stories.map((s) => (
                    <Link
                      key={s.id}
                      to="/s/$storyId"
                      params={{ storyId: s.id }}
                      className="block p-3 rounded-xl ring-1 ring-foreground/5 bg-foreground/[0.015] hover:ring-foreground/15 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-serif text-base lowercase truncate">{s.title}</div>
                          <div className="text-[11px] text-foreground/45 lowercase mt-0.5">
                            {s.status} · {s.contributors} authors
                          </div>
                        </div>
                        <span className="text-[10px] text-foreground/45 lowercase">open tools →</span>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <Link
                  to="/create"
                  className="block p-4 rounded-xl ring-1 ring-dashed ring-foreground/15 hover:ring-foreground/30 text-center text-[12px] text-foreground/50 hover:text-foreground/80 lowercase transition-colors"
                >
                  open your first season →
                </Link>
              )}
            </div>
          )}
          {tab === "activity" && (
            <Empty>activity feed coming soon.</Empty>
          )}
        </section>
      </main>

      <Sheet open={editOpen} onOpenChange={setEditOpen}>
        <SheetContent side="bottom" className="bg-background border-foreground/5 rounded-t-2xl sm:max-w-[480px] sm:mx-auto">
          <SheetHeader>
            <SheetTitle className="font-serif text-xl lowercase font-normal">edit bio</SheetTitle>
          </SheetHeader>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value.slice(0, 140))}
            rows={3}
            className="w-full mt-4 bg-foreground/[0.02] ring-1 ring-foreground/10 rounded-xl p-3 text-sm font-serif resize-none focus:outline-none focus:ring-foreground/30"
          />
          <div className="flex justify-end gap-2 mt-3">
            <button onClick={() => setEditOpen(false)} className="px-3 py-1.5 text-[12px] lowercase text-foreground/60">
              cancel
            </button>
            <button onClick={saveBio} className="px-4 py-1.5 text-[12px] lowercase bg-foreground text-background rounded-full">
              save
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-serif text-2xl text-foreground/90 tabular-nums">{value}</div>
      <div className="text-[10px] text-foreground/40 lowercase mt-0.5">{label}</div>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="py-10 text-center text-[12px] text-foreground/40 lowercase">{children}</div>
  );
}
