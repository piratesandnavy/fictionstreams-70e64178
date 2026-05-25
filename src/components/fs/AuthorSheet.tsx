import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useFsUi } from "./FsUiContext";
import { contributors } from "@/lib/mock-story";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";

export function AuthorSheet() {
  const { authorHandle, closeAuthor } = useFsUi();
  const author = contributors.find((c) => c.handle === authorHandle);
  const [following, setFollowing] = useState(false);

  useEffect(() => {
    if (authorHandle) setFollowing(false);
  }, [authorHandle]);

  return (
    <Sheet open={!!authorHandle} onOpenChange={(o) => !o && closeAuthor()}>
      <SheetContent
        side="bottom"
        className="bg-background border-foreground/5 rounded-t-2xl p-0 max-h-[85vh] overflow-y-auto sm:max-w-[480px] sm:mx-auto"
      >
        <SheetHeader className="sr-only">
          <SheetTitle>{author?.handle ?? "author"}</SheetTitle>
        </SheetHeader>
        {author && (
          <div className="px-6 pt-6 pb-8">
            <div className="flex items-center gap-3">
              <div className={cn("size-12 rounded-full outline-1 -outline-offset-1 outline-black/5", author.hue)} />
              <div className="flex-1 min-w-0">
                <div className="font-serif text-2xl lowercase">{author.handle}</div>
                <p className="text-[12px] text-foreground/50 lowercase mt-0.5">{author.bio}</p>
              </div>
              <button
                onClick={() => setFollowing((f) => !f)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-[11px] lowercase ring-1 transition-colors shrink-0",
                  following
                    ? "ring-accent/40 bg-accent/10 text-foreground"
                    : "ring-foreground/15 text-foreground/70 hover:ring-foreground/30",
                )}
              >
                {following ? "backing" : "back"}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-6 pt-5 border-t border-foreground/5">
              <Stat label="accepted" value={String(author.accepted)} />
              <Stat label="earned ★" value={author.earned} />
              <Stat label="win rate" value={`${author.winRate}%`} />
            </div>

            <div className="mt-6">
              <div className="text-[10px] tracking-widest text-foreground/30 uppercase mb-3">
                accepted branches
              </div>
              <div className="space-y-2">
                {author.recent.map((r) => (
                  <div key={r.id} className="p-3 rounded-xl ring-1 ring-foreground/5 bg-foreground/[0.015]">
                    <p className="font-serif text-sm leading-snug text-foreground/80 line-clamp-2">{r.text}</p>
                    <div className="text-[10px] text-foreground/35 lowercase mt-1.5 tabular-nums">
                      {r.stakes} ★
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Link
              to="/u/$handle"
              params={{ handle: author.handle.replace(/^@/, "") }}
              onClick={closeAuthor}
              className="block mt-5 text-[12px] text-foreground/50 hover:text-foreground lowercase"
            >
              view full profile →
            </Link>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-serif text-xl text-foreground/90 tabular-nums">{value}</div>
      <div className="text-[10px] text-foreground/40 lowercase mt-0.5">{label}</div>
    </div>
  );
}
