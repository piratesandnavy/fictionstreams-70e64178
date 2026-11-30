import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { stories } from "@/lib/mock-stories";
import { contributors } from "@/lib/mock-story";
import { Search as SearchIcon } from "lucide-react";
import { BackButton } from "@/components/fs/BackButton";
import { DesktopShell, RailSection } from "@/components/fs/DesktopShell";
import { SoftDissolve } from "@/components/fs/SoftDissolve";
import { cn } from "@/lib/utils";


export const Route = createFileRoute("/search")({
  head: () => ({
    meta: [
      { title: "search — fictionstreams" },
      {
        name: "description",
        content:
          "Search across every collaborative story on fictionstreams — find stories, individual drops, and authors by name or by what's inside the prose.",
      },
      { property: "og:title", content: "search fictionstreams" },
      {
        property: "og:description",
        content:
          "Search across every collaborative story on fictionstreams — find stories, individual drops, and authors by name or by what's inside the prose.",
      },
      { property: "og:url", content: "https://fictionstreams.com/search" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://fictionstreams.com/search" }],
  }),
  component: SearchRoute,
});

function SearchRoute() {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();

  const results = useMemo(() => {
    if (!query) return { stories: [], branches: [], authors: [] };

    const matchedStories = stories.filter(
      (s) =>
        s.title.toLowerCase().includes(query) ||
        s.tagline.toLowerCase().includes(query),
    );

    const matchedBranches: { storyId: string; storyTitle: string; branchId: string; text: string }[] = [];
    stories.forEach((s) => {
      (s.canonical ?? []).forEach((b) => {
        if (b.text.toLowerCase().includes(query)) {
          matchedBranches.push({ storyId: s.id, storyTitle: s.title, branchId: b.id, text: b.text });
        }
      });
    });

    const matchedAuthors = contributors.filter(
      (c) =>
        c.handle.toLowerCase().includes(query) ||
        c.bio.toLowerCase().includes(query),
    );

    return { stories: matchedStories, branches: matchedBranches, authors: matchedAuthors };
  }, [query]);

  const total = results.stories.length + results.branches.length + results.authors.length;

  const SUGGESTIONS = ["radio", "lighthouse", "tide", "neon", "@mira"];

  const railLeft = (
    <div>
      <RailSection label="try">
        <div className="flex flex-col gap-1">
          {SUGGESTIONS.map((t) => (
            <button
              key={t}
              onClick={() => setQ(t)}
              className={cn(
                "text-left px-2 py-1.5 rounded-md text-[12px] lowercase transition-colors",
                q === t
                  ? "bg-foreground/[0.06] text-foreground"
                  : "text-foreground/55 hover:bg-foreground/[0.03] hover:text-foreground",
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </RailSection>
      <RailSection label="filters">
        <p className="text-[11px] text-foreground/45 lowercase leading-snug">
          searching across stories, beats, and authors. type @ to narrow to authors.
        </p>
      </RailSection>
    </div>
  );

  const railRight = query && total > 0 ? (
    <div>
      <RailSection label="results">
        <ul className="space-y-1 text-[12px] lowercase">
          <li className="flex items-center justify-between">
            <a href="#r-stories" className="text-foreground/65 hover:text-foreground">stories</a>
            <span className="text-foreground/35 tabular-nums">{results.stories.length}</span>
          </li>
          <li className="flex items-center justify-between">
            <a href="#r-branches" className="text-foreground/65 hover:text-foreground">branches</a>
            <span className="text-foreground/35 tabular-nums">{results.branches.length}</span>
          </li>
          <li className="flex items-center justify-between">
            <a href="#r-authors" className="text-foreground/65 hover:text-foreground">authors</a>
            <span className="text-foreground/35 tabular-nums">{results.authors.length}</span>
          </li>
        </ul>
      </RailSection>
    </div>
  ) : null;

  return (
    <SoftDissolve className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 bg-background/85 backdrop-blur-sm border-b border-foreground/5">
        <div className="max-w-[480px] mx-auto px-6 py-3 flex items-center gap-3 lg:max-w-[1280px]">
          <BackButton fallback={{ to: "/" }} label="back to discovery" />
          <div className="flex-1 flex items-center gap-2">
            <SearchIcon className="size-4 text-foreground/40" aria-hidden="true" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="search stories, branches, authors..."
              aria-label="search stories, branches, and authors"
              className="flex-1 bg-transparent outline-none text-sm placeholder:text-foreground/30"
            />
          </div>
        </div>
      </header>

      <DesktopShell
        railTopClassName="top-16"
        left={railLeft}
        right={railRight}
        center={
          <main className="max-w-[480px] mx-auto px-6 py-6 pb-20 space-y-8">
            <h1 className="sr-only">search fictionstreams</h1>
            {!query ? (
              <div className="space-y-6">
                <div className="text-center text-[12px] text-foreground/40 lowercase pt-8">
                  search stories, beats, or authors.
                </div>
                <div className="lg:hidden">
                  <div className="text-[10px] tracking-widest text-foreground/30 uppercase mb-2">try</div>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTIONS.map((t) => (
                      <button
                        key={t}
                        onClick={() => setQ(t)}
                        className="px-2.5 py-1 rounded-full text-[11px] lowercase ring-1 ring-foreground/10 text-foreground/60 hover:text-foreground hover:ring-foreground/30 transition-colors"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : total === 0 ? (
              <div className="py-16 text-center text-[12px] text-foreground/40 lowercase">
                no matches for "{q}".
              </div>
            ) : (
              <>
                {results.stories.length > 0 && (
                  <Section id="r-stories" label={`stories (${results.stories.length})`}>
                    {results.stories.map((s) => (
                      <Link
                        key={s.id}
                        to="/s/$storyId/read"
                        params={{ storyId: s.id }}
                        className="block p-3 rounded-xl ring-1 ring-foreground/5 hover:bg-foreground/[0.03] transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className={cn("size-10 rounded-lg bg-gradient-to-br shrink-0", s.gradient)} />
                          <div className="min-w-0">
                            <div className="font-serif text-base lowercase truncate">
                              <Highlight text={s.title} q={query} />
                            </div>
                            <div className="text-[11px] text-foreground/50 lowercase truncate">
                              <Highlight text={s.tagline} q={query} />
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </Section>
                )}

                {results.branches.length > 0 && (
                  <Section id="r-branches" label={`branches (${results.branches.length})`}>
                    {results.branches.map((b, i) => (
                      <Link
                        key={i}
                        to="/s/$storyId/read"
                        params={{ storyId: b.storyId }}
                        search={{ beat: b.branchId }}
                        className="block p-3 rounded-xl ring-1 ring-foreground/5 hover:bg-foreground/[0.03] transition-colors"
                      >
                        <p className="font-serif text-sm leading-snug text-foreground/80 line-clamp-2">
                          <Highlight text={b.text} q={query} />
                        </p>
                        <div className="text-[10px] text-foreground/35 lowercase mt-1.5">
                          from {b.storyTitle} · jump to drop
                        </div>
                      </Link>
                    ))}
                  </Section>
                )}

                {results.authors.length > 0 && (
                  <Section id="r-authors" label={`authors (${results.authors.length})`}>
                    {results.authors.map((a) => (
                      <Link
                        key={a.handle}
                        to="/u/$handle"
                        params={{ handle: a.handle.replace(/^@/, "") }}
                        className="block p-3 rounded-xl ring-1 ring-foreground/5 hover:bg-foreground/[0.03] transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className={cn("size-9 rounded-full outline-1 -outline-offset-1 outline-black/5 shrink-0", a.hue)} />
                          <div className="min-w-0">
                            <div className="font-serif text-base lowercase">
                              <Highlight text={a.handle} q={query} />
                            </div>
                            <div className="text-[11px] text-foreground/50 lowercase truncate">
                              <Highlight text={a.bio} q={query} />
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </Section>
                )}
              </>
            )}
          </main>
        }
      />
    </SoftDissolve>
  );
}

function Section({ id, label, children }: { id?: string; label: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20">
      <h2 className="text-[10px] tracking-widest text-foreground/30 uppercase mb-2 font-normal">{label}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}


function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q);
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-accent/30 text-foreground rounded px-0.5">{text.slice(idx, idx + q.length)}</mark>
      {text.slice(idx + q.length)}
    </>
  );
}
