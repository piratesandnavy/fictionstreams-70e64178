import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { contributors } from "@/lib/mock-story";
import { useFsUi } from "@/components/fs/FsUiContext";
import { ChevronLeft, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

export const Route = createFileRoute("/u/$handle")({
  head: ({ params }) => ({
    meta: [
      { title: `@${params.handle} — fictionstreams` },
      { name: "description", content: `profile of @${params.handle}` },
    ],
  }),
  component: ProfileRoute,
});

function ProfileRoute() {
  const { handle } = Route.useParams();
  const fullHandle = `@${handle}`;
  const author = contributors.find((c) => c.handle === fullHandle);
  const { user } = useFsUi();
  const isOwn = user?.handle === fullHandle;
  const [bio, setBio] = useState(author?.bio ?? "");
  const [editOpen, setEditOpen] = useState(false);
  const [following, setFollowing] = useState(false);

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
            <p className="text-[13px] text-foreground/55 lowercase mt-1 leading-snug">{bio}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 mt-5">
          {isOwn ? (
            <button
              onClick={() => setEditOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] lowercase ring-1 ring-foreground/15 hover:ring-foreground/30 transition-colors"
            >
              <Pencil className="size-3" />
              edit bio
            </button>
          ) : (
            <button
              onClick={() => setFollowing((f) => !f)}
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
          <Stat label="earned ★" value={author.earned} />
          <Stat label="win rate" value={`${author.winRate}%`} />
        </div>

        <section className="mt-10">
          <div className="text-[10px] tracking-widest text-foreground/30 uppercase mb-3">
            accepted branches
          </div>
          {author.recent.length === 0 ? (
            <div className="py-10 text-center text-[12px] text-foreground/40 lowercase">
              no canon yet. keep writing.
            </div>
          ) : (
            <div className="space-y-2">
              {author.recent.map((r) => (
                <div key={r.id} className="p-4 rounded-xl ring-1 ring-foreground/5 bg-foreground/[0.015]">
                  <p className="font-serif text-base leading-snug text-foreground/85">{r.text}</p>
                  <div className="text-[10px] text-foreground/35 lowercase mt-2 tabular-nums">
                    {r.stakes} ★
                  </div>
                </div>
              ))}
            </div>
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
            <button onClick={() => setEditOpen(false)} className="px-4 py-1.5 text-[12px] lowercase bg-foreground text-background rounded-full">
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
