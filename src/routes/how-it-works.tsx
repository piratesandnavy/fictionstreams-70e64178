import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Bot, Check, Clapperboard, Play, RotateCcw, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { CANON_QUORUM } from "@/lib/quorum";
import { arenaStanding, WRITER_RAKE_PCT } from "@/lib/voting-arena";
import { unlockSplit } from "@/lib/visual-ladder";
import {
  DEMO_BET,
  playDemoRound,
  WALKTHROUGH_SEEN_KEY,
  type DemoBranchId,
} from "@/lib/walkthrough";

const PAGE_URL = "https://www.fictionstreams.com/how-it-works";
const TITLE = "How FictionStreams works — a story in four acts";
const DESCRIPTION =
  "One writer opens a world in 280 characters. Anyone writes what happens next, readers vote it into canon, and producers turn it into film.";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: PAGE_URL },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
  }),
  component: HowItWorks,
});

const ACTS = ["Prologue", "Act I · The Spark", "Act II · The Divergence", "Act III · The Arena", "Act IV · The Screen", "Curtain"] as const;

const OPENING =
  "The neon motel sign buzzed twice, then died. In the back seat of the Impala, the metal suitcase clicked open on its own.";

const BRANCHES: { id: DemoBranchId; letter: string; handle: string; automated?: boolean; text: string }[] = [
  { id: "a", letter: "A", handle: "marlowe", text: "Mara reached into the glow. Her fingers closed on something cold, porcelain, and faintly breathing." },
  { id: "b", letter: "B", handle: "devon", text: "Headlights swept the lot and caught two figures on the asphalt, both wearing Mara's face." },
  { id: "c", letter: "C", handle: "quill", automated: true, text: "Somewhere inside the dashboard a chime began counting down, in a voice she had buried." },
];

function delay(ms: number): CSSProperties {
  return { ["--reveal-delay" as string]: `${ms}ms` };
}

function HowItWorks() {
  const root = useRef<HTMLDivElement>(null);
  const [act, setAct] = useState(0);
  const [armed, setArmed] = useState(false);
  const [reached, setReached] = useState<boolean[]>(() => ACTS.map(() => false));

  useEffect(() => {
    try {
      localStorage.setItem(WALKTHROUGH_SEEN_KEY, "1");
    } catch {
      /* private browsing: the walkthrough simply stays reachable by link */
    }
    const el = root.current;
    if (!el) return;
    const sections = Array.from(el.querySelectorAll<HTMLElement>("[data-act]"));
    const indexOf = (target: Element) => Number((target as HTMLElement).dataset["act"] ?? 0);
    const reveal = new IntersectionObserver(
      (entries) => {
        const hits = entries.filter((e) => e.isIntersecting).map((e) => indexOf(e.target));
        if (hits.length) setReached((prev) => prev.map((v, i) => v || hits.includes(i)));
      },
      { threshold: 0.2 },
    );
    const spotlight = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setAct(indexOf(e.target));
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const s of sections) {
      reveal.observe(s);
      spotlight.observe(s);
    }
    setArmed(true);
    return () => {
      reveal.disconnect();
      spotlight.disconnect();
    };
  }, []);

  const seen = (i: number) => (reached[i] ? { "data-in-view": "" } : { "data-in-view": undefined });

  return (
    <div ref={root} data-armed={armed ? "" : undefined} className="theater relative min-h-screen overflow-x-clip">
      <div className="theater-grain" aria-hidden />

      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 sm:grid-cols-[1fr_auto_1fr]">
          <Link to="/" className="hidden truncate font-serif text-lg italic sm:block">
            fictionstreams
          </Link>
          <p
            data-testid="act-indicator"
            aria-live="polite"
            className="min-w-0 truncate text-[11px] uppercase tracking-[0.22em] text-muted-foreground sm:text-center"
          >
            {ACTS[act]}
          </p>
          <Link
            to="/"
            className="justify-self-end rounded-full px-3.5 py-1.5 text-xs font-medium ring-1 ring-foreground/25 transition-colors hover:bg-foreground hover:text-background"
          >
            Skip to stories →
          </Link>
        </div>
        <div className="h-px bg-accent/70 transition-[width] duration-500" style={{ width: `${(act / (ACTS.length - 1)) * 100}%` }} aria-hidden />
      </header>

      {/* Prologue */}
      <section data-act={0} {...seen(0)} className="relative mx-auto flex min-h-[78svh] max-w-5xl flex-col justify-center px-5 py-20">
        <div className="theater-spot" aria-hidden />
        <p className="act-reveal text-[11px] uppercase tracking-[0.3em] text-accent">How it works</p>
        <h1 className="act-reveal mt-5 max-w-3xl font-serif text-[52px] italic leading-[1.02] tracking-tight text-balance sm:text-7xl lg:text-8xl" style={delay(120)}>
          A story, in four acts.
        </h1>
        <p className="act-reveal mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg" style={delay(260)}>
          Nobody writes a story alone here. Follow one from its first line to the screen — and try each part yourself on the way down.
        </p>
        <p className="act-reveal mt-14 text-xs uppercase tracking-[0.25em] text-muted-foreground" style={delay(420)}>
          <span className="theater-cue mr-2 inline-block" aria-hidden>↓</span>
          Scroll to raise the curtain
        </p>
      </section>

      <Act index={1} seen={seen(1)} kicker="01 · Creation" title="Every world starts with a single drop.">
        <ActCopy>
          <p>A writer opens a story with one drop: 280 characters, a cover, a genre. No pitch, no gatekeeper.</p>
          <p>The moment it is published, the story belongs to everyone who wants to answer it.</p>
        </ActCopy>
        <SparkStage playing={!!reached[1]} />
      </Act>

      <Act index={2} seen={seen(2)} kicker="02 · Branching" title="Anyone can write what happens next.">
        <ActCopy>
          <p>Writers propose competing next drops. The first proposal starts the round clock.</p>
          <p>Three directions, three voices. Only one of them will become the story.</p>
        </ActCopy>
        <div className="space-y-3">
          {BRANCHES.map((b, i) => (
            <article key={b.id} className="act-reveal rounded-2xl bg-card p-5 ring-1 ring-border" style={{ ...delay(180 + i * 180), marginLeft: `${i * 6}%` }}>
              <BranchByline letter={b.letter} handle={b.handle} automated={b.automated} />
              <p className="mt-2 font-book text-[17px] leading-[1.65]">{b.text}</p>
            </article>
          ))}
        </div>
      </Act>

      <Act index={3} seen={seen(3)} kicker="03 · The Arena" title="Vote for free. Bet stars if you dare.">
        <ActCopy>
          <p>
            Every reader gets one free vote per round, and can switch it until the clock runs out. A branch needs {CANON_QUORUM} unique votes
            and a clear lead to become canon — stars never buy a win.
          </p>
          <p>
            Betting is a separate side game: stars bet on losing branches are shared among those who backed the winner, after {WRITER_RAKE_PCT}% goes to
            the writer of the winning drop.
          </p>
        </ActCopy>
        <ArenaStage />
      </Act>

      <Act index={4} seen={seen(4)} kicker="04 · Production" title="From words on a page to a scene on screen.">
        <ActCopy>
          <p>Producers cast the characters into a deck of portraits, then direct illustrated panels and short films from the drops that made canon.</p>
          <p>When a reader unlocks a film, the stars are split between the producer, the cast deck's creator and the writer of the drop.</p>
        </ActCopy>
        <ScreenStage />
      </Act>

      {/* Curtain */}
      <section data-act={5} {...seen(5)} className="relative mx-auto flex min-h-[70svh] max-w-3xl flex-col items-center justify-center px-5 py-24 text-center">
        <div className="theater-spot" aria-hidden />
        <h2 className="act-reveal font-serif text-5xl italic leading-[1.05] text-balance sm:text-7xl">Stories Are Better Together.</h2>
        <p className="act-reveal mt-5 text-sm text-muted-foreground" style={delay(150)}>
          Free to read · Free to vote · Written by everyone
        </p>
        <div className="act-reveal mt-9 flex w-full flex-col gap-3 sm:w-auto sm:flex-row" style={delay(300)}>
          <Link to="/create" className="rounded-full bg-accent px-7 py-3.5 text-sm font-semibold text-accent-foreground transition-transform hover:scale-[1.02]">
            Start a story
          </Link>
          <Link to="/" className="rounded-full px-7 py-3.5 text-sm font-semibold ring-1 ring-foreground/30 transition-colors hover:bg-foreground hover:text-background">
            Explore stories & vote
          </Link>
        </div>
      </section>
    </div>
  );
}

function Act({
  index,
  seen,
  kicker,
  title,
  children,
}: {
  index: number;
  seen: { "data-in-view": string | undefined };
  kicker: string;
  title: string;
  children: [ReactNode, ReactNode];
}) {
  return (
    <section data-act={index} {...seen} className="mx-auto max-w-5xl border-t border-border px-5 py-20 lg:grid lg:min-h-[88svh] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-16 lg:py-28">
      <div>
        <p className="act-reveal text-[11px] uppercase tracking-[0.3em] text-accent">{kicker}</p>
        <h2 className="act-reveal mt-4 font-serif text-[40px] italic leading-[1.06] tracking-tight text-balance sm:text-5xl" style={delay(100)}>
          {title}
        </h2>
        {children[0]}
      </div>
      <div className="mt-10 lg:mt-0">{children[1]}</div>
    </section>
  );
}

function ActCopy({ children }: { children: ReactNode }) {
  return (
    <div className="act-reveal mt-6 max-w-md space-y-4 text-[15px] leading-relaxed text-muted-foreground" style={delay(220)}>
      {children}
    </div>
  );
}

function BranchByline({ letter, handle, automated }: { letter: string; handle: string; automated?: boolean | undefined }) {
  return (
    <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
      <span className="grid size-5 place-items-center rounded-full bg-accent/15 text-[10px] font-semibold text-accent">{letter}</span>
      <span className="normal-case tracking-normal">@{handle}</span>
      {automated && <Bot className="size-3.5" aria-label="Automated account" />}
    </p>
  );
}

/* ---------- Act I ---------- */

function SparkStage({ playing }: { playing: boolean }) {
  const [typed, setTyped] = useState(OPENING.length);

  useEffect(() => {
    if (!playing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setTyped(0);
    const id = setInterval(() => {
      setTyped((n) => {
        if (n >= OPENING.length) {
          clearInterval(id);
          return n;
        }
        return n + 1;
      });
    }, 34);
    return () => clearInterval(id);
  }, [playing]);

  const done = typed >= OPENING.length;
  return (
    <article className="act-reveal rounded-2xl bg-card p-6 ring-1 ring-border sm:p-8" style={delay(200)} aria-label="Opening drop">
      <p className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
        <span>Drop 01 · Opening</span>
        <span className="normal-case tracking-normal">@elena</span>
      </p>
      <p className="relative mt-5 font-book text-xl leading-[1.65] sm:text-2xl sm:leading-[1.6]">
        {/* The full line holds the card's height so nothing shifts while it types. */}
        <span className="invisible" aria-hidden>{OPENING}</span>
        <span className="absolute inset-0" data-testid="typed-drop">
          {OPENING.slice(0, typed)}
          {!done && <span className="theater-caret" aria-hidden />}
        </span>
      </p>
      <p className="mt-5 text-right text-xs tabular-nums text-muted-foreground">{typed} / 280</p>
    </article>
  );
}

/* ---------- Act III ---------- */

function ArenaStage() {
  const [vote, setVote] = useState<DemoBranchId | null>(null);
  const [betting, setBetting] = useState(false);
  const [closed, setClosed] = useState(false);
  const round = playDemoRound(vote, betting);
  const standing = arenaStanding(round.tallies);
  const winner = BRANCHES.find((b) => b.id === round.winnerId);
  const settled = closed && !!winner;

  function reset() {
    setVote(null);
    setBetting(false);
    setClosed(false);
  }

  return (
    <div className="act-reveal rounded-2xl bg-card p-5 ring-1 ring-border sm:p-6" style={delay(200)} data-testid="arena-demo">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-accent">
          <span className={cn("size-1.5 rounded-full bg-accent", !settled && "animate-pulse")} aria-hidden />
          {settled ? "Round settled" : "Round open"}
        </p>
        <p className="text-[11px] text-muted-foreground">Practice round · nothing is charged</p>
      </div>

      <ul className="mt-4 space-y-2.5">
        {BRANCHES.map((b) => {
          const tally = round.tallies.find((t) => t.branchId === b.id);
          const votes = tally?.voterCount ?? 0;
          const mine = vote === b.id;
          const won = settled && round.winnerId === b.id;
          return (
            <li
              key={b.id}
              className={cn(
                "rounded-xl p-3.5 ring-1 transition-all duration-500",
                won ? "bg-accent/15 ring-accent" : mine ? "ring-accent/60" : "ring-border",
                settled && !won && "opacity-45",
              )}
            >
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <BranchByline letter={b.letter} handle={b.handle} automated={b.automated} />
                  <p className="mt-1.5 font-book text-[15px] leading-[1.6]">{b.text}</p>
                </div>
                <button
                  type="button"
                  aria-pressed={mine}
                  disabled={settled}
                  onClick={() => {
                    setVote(mine ? null : b.id);
                    setClosed(false);
                  }}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    mine ? "bg-accent text-accent-foreground" : "ring-1 ring-foreground/30 hover:bg-foreground hover:text-background",
                  )}
                >
                  {mine ? "Voted" : `Vote ${b.letter}`}
                </button>
              </div>
              <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
                <span className="flex gap-1" aria-hidden>
                  {Array.from({ length: CANON_QUORUM }, (_, i) => (
                    <span key={i} className={cn("h-1 w-6 rounded-full transition-colors", i < votes ? "bg-accent" : "bg-foreground/15")} />
                  ))}
                </span>
                <span className="tabular-nums">
                  {votes} / {CANON_QUORUM} votes
                </span>
                {(tally?.total ?? 0) > 0 && <span className="tabular-nums">· {tally?.total}★ bet</span>}
                {won && <span className="ml-auto font-semibold text-accent">Canon · Drop 02</span>}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 min-h-[92px]" aria-live="polite">
        {settled && winner ? (
          <div data-testid="arena-result" className="space-y-1.5 text-sm">
            <p className="flex items-center gap-1.5 font-semibold">
              <Check className="size-4 text-accent" /> Branch {winner.letter} joins the story as Drop 02.
            </p>
            {round.rake > 0 && (
              <p className="text-muted-foreground">
                @{winner.handle} earns {round.rake}★ — the writer's {WRITER_RAKE_PCT}% of stars bet on the other branches.
              </p>
            )}
            {round.returned !== undefined && (
              <p className="text-muted-foreground">
                Your {DEMO_BET}★ bet comes back as <span className="font-semibold text-foreground">{round.returned}★</span>.
              </p>
            )}
            <button type="button" onClick={reset} className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline">
              <RotateCcw className="size-3.5" /> Play the round again
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground" data-testid="arena-status">
              {closed
                ? "No clear leader, so the round waits. Switch your vote to break the tie."
                : vote
                  ? standing.message
                  : "Cast your free vote to see what happens."}
            </p>
            {vote && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={betting}
                  onClick={() => setBetting((v) => !v)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors",
                    betting ? "bg-accent/20 text-foreground ring-1 ring-accent" : "ring-1 ring-foreground/30 hover:bg-foreground/10",
                  )}
                >
                  <Star className="size-3.5" /> {betting ? `${DEMO_BET}★ bet on your pick` : `Bet ${DEMO_BET}★ on your pick`}
                </button>
                <button
                  type="button"
                  onClick={() => setClosed(true)}
                  className="rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background transition-opacity hover:opacity-90"
                >
                  Let the clock run out
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Act IV ---------- */

function ScreenStage() {
  const [unlocked, setUnlocked] = useState(false);
  const split = unlockSplit("video", true);
  const shares = [
    { label: "Producer", who: "@ines", stars: split.producer },
    { label: "Cast deck", who: "@marlowe", stars: split.cast },
    { label: "Drop writer", who: "@elena", stars: split.author },
    { label: "FictionStreams", who: "", stars: split.treasury },
  ];

  return (
    <div className="space-y-3" data-testid="screen-demo">
      <div className="act-reveal rounded-2xl bg-card p-5 ring-1 ring-border" style={delay(180)}>
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Cast deck · Retro Sci-Fi · by @marlowe</p>
        <div className="mt-3 flex gap-3">
          {[
            { name: "Mara", tone: "from-accent/50 to-accent/5" },
            { name: "The Double", tone: "from-foreground/35 to-foreground/5" },
          ].map((c) => (
            <div key={c.name} className="w-24">
              <div className={cn("grid aspect-[3/4] place-items-end rounded-lg bg-linear-to-b p-2 ring-1 ring-border", c.tone)}>
                <span className="font-serif text-3xl italic leading-none">{c.name.replace("The ", "").charAt(0)}</span>
              </div>
              <p className="mt-1.5 truncate text-xs">{c.name}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="act-reveal overflow-hidden rounded-2xl bg-card ring-1 ring-border" style={delay(360)}>
        <div className="theater-film relative aspect-video" data-playing={unlocked ? "" : undefined}>
          <span className="theater-neon absolute left-[9%] top-[16%] font-serif text-3xl italic sm:text-4xl" aria-hidden>
            Motel
          </span>
          <span className="theater-beam" aria-hidden />
          {!unlocked ? (
            <div className="absolute inset-0 grid place-items-center bg-background/55 backdrop-blur-[2px]">
              <button
                type="button"
                onClick={() => setUnlocked(true)}
                className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-transform hover:scale-[1.03]"
              >
                <Play className="size-4 fill-current" /> Unlock the film · {split.price}★
              </button>
            </div>
          ) : (
            <p className="absolute inset-x-0 bottom-5 px-6 text-center font-book text-sm italic leading-snug sm:text-base">
              “The neon motel sign buzzed twice, then died.”
            </p>
          )}
          <span className="theater-progress" aria-hidden />
        </div>
        <div className="p-5">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <Clapperboard className="size-3.5 text-accent" /> Animated by @ines · Cast by @marlowe
          </p>
          <div className="mt-3 min-h-[104px] sm:min-h-[52px]" aria-live="polite">
            {unlocked ? (
              <ul data-testid="royalty-split" className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                {shares.map((s, i) => (
                  <li key={s.label} className="theater-pay flex items-baseline justify-between gap-2" style={{ animationDelay: `${i * 220}ms` }}>
                    <span className="min-w-0 truncate text-muted-foreground">
                      {s.label} {s.who && <span className="text-foreground/80">{s.who}</span>}
                    </span>
                    <span className="font-semibold tabular-nums">{s.stars}★</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Practice unlock · nothing is charged. Tap to see where a reader's {split.price}★ go.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
