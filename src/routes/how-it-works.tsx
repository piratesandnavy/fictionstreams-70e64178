import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, Check, Clapperboard, PenLine, Play, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { useScrollScenes } from "@/lib/use-scroll-scenes";
import { WALKTHROUGH_SEEN_KEY } from "@/lib/walkthrough";
import film from "@/assets/walkthrough/film.jpg.asset.json";
import panelSuitcase from "@/assets/walkthrough/panel-suitcase.jpg.asset.json";
import panelHand from "@/assets/walkthrough/panel-hand.jpg.asset.json";
import panelDoubles from "@/assets/walkthrough/panel-doubles.jpg.asset.json";
import socialPreview from "@/assets/walkthrough/social-preview.jpg.asset.json";
import { getRequestOrigin } from "@/lib/origin.functions";

const PAGE_URL = "https://www.fictionstreams.com/how-it-works";
const TITLE = "How FictionStreams works — Write, Vote, Watch";
const DESCRIPTION =
  "One story, written by everyone. Open a story in 280 characters, vote on what happens next, and watch the winning lines come to life.";

export const Route = createFileRoute("/how-it-works")({
  loader: async () => ({ origin: await getRequestOrigin() }),
  head: ({ loaderData }) => {
    const meta: Array<Record<string, string>> = [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: PAGE_URL },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ];
    if (loaderData) {
      const image = `${loaderData.origin}${socialPreview.url}`;
      meta.push(
        { property: "og:image", content: image },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { name: "twitter:image", content: image },
      );
    }
    return { meta, links: [{ rel: "canonical", href: PAGE_URL }] };
  },
  component: HowItWorks,
});

const STEPS = ["Write", "Vote", "Watch"] as const;

const OPENING =
  "The neon motel sign buzzed twice, then died. In the back seat of the Impala, the metal suitcase clicked open on its own.";
const WINNING = "Mara reached into the glow. Her fingers closed on something cold — and faintly breathing.";

const BRANCHES = [
  { letter: "A", handle: "marlowe", text: WINNING, badge: "bg-kn-coral text-background", fly: { "--fx": "-70vw", "--fr": "-16deg", "--rest": "-1.5deg" }, at: [0.56, 0.72] },
  { letter: "B", handle: "devon", text: "Headlights swept the lot and caught two figures, both wearing Mara's face.", badge: "bg-kn-teal text-background", fly: { "--fy": "70vh", "--fr": "8deg", "--rest": "1deg" }, at: [0.64, 0.8] },
  { letter: "C", handle: "ines", text: "Inside the dashboard, a chime began counting down in a voice she had buried.", badge: "bg-foreground text-background", fly: { "--fx": "70vw", "--fr": "16deg", "--rest": "-1deg" }, at: [0.72, 0.88] },
] as const;

const LANES = [
  { letter: "A", handle: "marlowe", votes: 128, width: "100%", fill: "bg-kn-coral", badge: "bg-kn-coral text-background", at: [0.24, 0.7] },
  { letter: "B", handle: "devon", votes: 97, width: "76%", fill: "bg-kn-teal", badge: "bg-kn-teal text-background", at: [0.1, 0.5] },
  { letter: "C", handle: "ines", votes: 41, width: "32%", fill: "bg-foreground", badge: "bg-foreground text-background", at: [0.14, 0.6] },
] as const;

const BURST = [
  [-150, -70], [-110, 40], [-60, -110], [-20, 70], [40, -90], [70, 50], [-190, 10], [10, -40],
] as const;

const PANELS = [
  { src: panelSuitcase.url, alt: "An open suitcase glowing on the back seat of a car", rest: "-3deg" },
  { src: panelHand.url, alt: "A woman reaching into a pool of golden light", rest: "2deg" },
  { src: panelDoubles.url, alt: "Headlights catching two identical women in a motel lot", rest: "-2deg" },
] as const;

/** A 0..1 slice of the enclosing scene's scroll progress, exposed to CSS as --k. */
function k(from: number, to: number): CSSProperties {
  return { ["--k" as string]: `clamp(0, calc((var(--p) - ${from}) * ${(1 / (to - from)).toFixed(4)}), 1)` };
}

function HowItWorks() {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const onActive = useCallback((i: number) => setActive(i), []);
  useScrollScenes(root, onActive);

  useEffect(() => {
    try {
      localStorage.setItem(WALKTHROUGH_SEEN_KEY, "1");
    } catch {
      /* private browsing: the walkthrough simply stays reachable by link */
    }
  }, []);

  return (
    <div ref={root} className="relative overflow-x-clip bg-background">
      <header className="fixed inset-x-0 top-0 z-40 bg-background/75 backdrop-blur-md">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 sm:grid-cols-[1fr_auto_1fr] sm:px-6">
          <Link to="/" className="hidden truncate font-serif text-xl sm:block">
            fictionstreams
          </Link>
          <ol data-testid="step-indicator" aria-label="Walkthrough steps" className="flex items-center gap-1 text-xs font-medium">
            {STEPS.map((label, i) => {
              const state = active === i + 1 ? "current" : active > i + 1 ? "done" : "ahead";
              return (
                <li
                  key={label}
                  aria-current={state === "current" ? "step" : undefined}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors duration-300",
                    state === "current" ? "bg-foreground text-background" : state === "done" ? "text-foreground" : "text-foreground/45",
                  )}
                >
                  <span className="tabular-nums">{state === "done" ? <Check className="size-3" aria-label="Done" /> : i + 1}</span>
                  {label}
                </li>
              );
            })}
          </ol>
          <Link
            to="/"
            className="justify-self-end rounded-full px-3.5 py-1.5 text-xs font-medium ring-1 ring-foreground/25 transition-colors hover:bg-foreground hover:text-background"
          >
            Skip to stories →
          </Link>
        </div>
        <div aria-hidden className="h-0.5 origin-left bg-kn-coral" style={{ transform: "scaleX(var(--page, 0))" }} />
      </header>

      <Hero />
      <WriteScene />
      <VoteScene />
      <WatchScene />
      <Finale />
    </div>
  );
}

/* ---------- Shared pieces ---------- */

function Scene({ len, wash, numeral, numeralClass, label, children }: {
  len: string; wash: string; numeral: string; numeralClass: string; label: string; children: ReactNode;
}) {
  return (
    <section data-scene="pin" aria-label={label} className="relative motion-safe:h-(--len)" style={{ ["--len" as string]: len }}>
      <div className={cn("relative flex min-h-svh flex-col items-center justify-center-safe overflow-hidden px-4 pb-8 pt-[72px] motion-safe:sticky motion-safe:top-0 motion-safe:h-svh sm:px-6 sm:pt-24", wash)}>
        <span
          aria-hidden
          className={cn("pointer-events-none absolute -left-[3vw] top-1/2 select-none font-serif text-[62vh] italic leading-none opacity-[0.13] lg:left-[2vw]", numeralClass)}
          style={{ transform: "translateY(calc(-50% + (0.5 - var(--p)) * 160px))" }}
        >
          {numeral}
        </span>
        {children}
      </div>
    </section>
  );
}

function Kicker({ n, label, className }: { n: number; label: string; className: string }) {
  return (
    <p className={cn("relative z-10 inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-3.5 text-xs font-semibold uppercase tracking-[0.18em]", className)}>
      <span className="grid size-6 place-items-center rounded-full bg-background text-foreground tabular-nums">{n}</span>
      {label}
    </p>
  );
}

/** Two headlines sharing one spot: the first lifts away and the second rises as the scene passes `at`. */
function SwapHeadline({ first, second, at }: { first: ReactNode; second: ReactNode; at: number }) {
  return (
    <h2 className="relative z-10 mt-3 grid max-w-4xl text-center font-serif text-[34px] leading-[1.04] tracking-tight text-balance sm:mt-5 sm:text-6xl lg:text-7xl">
      <span className="kn kn-out col-start-1 row-start-1 motion-reduce:hidden" style={k(at, at + 0.09)}>{first} </span>
      <span className="kn kn-rise col-start-1 row-start-1" style={k(at + 0.06, at + 0.16)}>{second}</span>
    </h2>
  );
}

function Byline({ letter, handle, badge }: { letter: string; handle: string; badge: string }) {
  return (
    <p className="flex items-center gap-2 text-xs text-foreground/65">
      <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold", badge)}>{letter}</span>
      <span className="truncate">@{handle}</span>
    </p>
  );
}

/* ---------- Opening ---------- */

const TILES = [
  { icon: PenLine, tone: "bg-kn-coral text-background", pos: "left-[5%] top-[13%] lg:left-[11%] lg:top-[21%]", rot: -12, lift: 260, delay: "0s" },
  { icon: Check, tone: "bg-kn-sun text-foreground", pos: "right-[6%] top-[17%] lg:right-[12%] lg:top-[17%]", rot: 9, lift: 420, delay: "-1.2s" },
  { icon: Star, tone: "bg-foreground text-kn-sun", pos: "left-[8%] bottom-[13%] lg:left-[16%] lg:bottom-[17%]", rot: 14, lift: 180, delay: "-2.4s" },
  { icon: Clapperboard, tone: "bg-kn-teal text-background", pos: "right-[7%] bottom-[16%] lg:right-[15%] lg:bottom-[21%]", rot: -7, lift: 340, delay: "-3.3s" },
] as const;

function Hero() {
  return (
    <section data-scene="exit" className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-5 pb-16 pt-24 text-center">
      {TILES.map((t) => (
        <div
          key={t.pos}
          aria-hidden
          className={cn("absolute", t.pos)}
          style={{ transform: `translate3d(0, calc(var(--p) * -${t.lift}px), 0) rotate(calc(${t.rot}deg + var(--p) * ${t.rot * 3}deg))` }}
        >
          <div
            className={cn("kn-float grid size-16 place-items-center rounded-[22px] shadow-xl shadow-foreground/15 sm:size-24 sm:rounded-[30px] lg:size-28", t.tone)}
            style={{ ["--float-delay" as string]: t.delay }}
          >
            <t.icon className="size-7 sm:size-10 lg:size-12" strokeWidth={1.75} />
          </div>
        </div>
      ))}

      <div style={{ transform: "scale(calc(1 - var(--p) * 0.14))", opacity: "calc(1 - var(--p) * 1.5)" }}>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-kn-coral">How FictionStreams works</p>
        <h1 className="mx-auto mt-5 max-w-4xl font-serif text-[58px] leading-[0.98] tracking-tight text-balance sm:text-8xl lg:text-[136px]">
          One story.
          <br />
          Written by{" "}
          <span className="relative inline-block italic">
            everyone.
            <svg aria-hidden viewBox="0 0 300 18" preserveAspectRatio="none" className="absolute -bottom-[0.06em] left-0 h-[0.14em] w-full text-kn-coral">
              <path d="M3 12 C 40 2, 70 16, 110 8 S 190 2, 230 10 S 280 12, 297 6" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </span>
        </h1>
        <p className="mx-auto mt-7 max-w-md text-base leading-relaxed text-foreground/70 sm:text-xl">Three things happen here. Scroll, and watch a story get made.</p>
        <ul className="mt-8 flex items-center justify-center gap-2 text-sm font-semibold">
          <li className="rounded-full bg-kn-coral px-4 py-1.5 text-background">Write</li>
          <li className="rounded-full bg-kn-sun px-4 py-1.5 text-foreground">Vote</li>
          <li className="rounded-full bg-kn-teal px-4 py-1.5 text-background">Watch</li>
        </ul>
      </div>

      <p className="absolute inset-x-0 bottom-10 flex flex-col items-center gap-2 text-[11px] font-medium uppercase tracking-[0.25em] text-foreground/55 sm:bottom-12" style={{ opacity: "calc(1 - var(--p) * 4)" }}>
        Scroll
        <span aria-hidden className="relative h-8 w-0.5 overflow-hidden rounded-full bg-foreground/30">
          <span className="kn-cue absolute inset-x-0 top-0 h-3 bg-foreground" />
        </span>
      </p>
    </section>
  );
}

/* ---------- 1 · Write ---------- */

function WriteScene() {
  return (
    <Scene len="340svh" label="Write" numeral="1" numeralClass="text-kn-coral" wash="bg-[color-mix(in_oklab,var(--kn-coral)_9%,var(--background))]">
      <Kicker n={1} label="Write" className="bg-kn-coral text-background" />
      <SwapHeadline
        at={0.44}
        first={<>It starts with <em className="text-kn-coral">a few lines.</em></>}
        second={<>Then <em className="text-kn-coral">anyone</em> writes what happens next.</>}
      />

      <div className="relative z-10 mt-5 flex w-full max-w-[920px] flex-col items-center sm:mt-9">
        <article
          aria-label="Opening drop"
          className="kn w-full max-w-[540px] origin-top rounded-3xl bg-card p-4 shadow-2xl shadow-kn-coral/15 ring-1 ring-foreground/5 sm:p-7"
          style={{ ...k(0.48, 0.62), transform: "scale(calc(1 - var(--e) * 0.06))" }}
        >
          <p className="flex items-center justify-between gap-3 text-xs text-foreground/65">
            <span className="font-semibold uppercase tracking-[0.18em] text-kn-coral">Opening drop</span>
            <span>@elena</span>
          </p>
          <p className="relative mt-2.5 font-book text-[16px] leading-[1.55] sm:mt-4 sm:text-[22px] sm:leading-[1.5]">
            {/* The full line holds the card's height so nothing shifts while it types. */}
            <span className="invisible" aria-hidden>{OPENING}</span>
            <span className="absolute inset-0" data-typed={OPENING} data-from="0.04" data-to="0.4">{OPENING}</span>
          </p>
          <div className="mt-3 flex items-center gap-3 sm:mt-5">
            <span aria-hidden className="h-1 flex-1 overflow-hidden rounded-full bg-foreground/8">
              <span className="kn-bar block h-full rounded-full bg-kn-coral" style={{ ...k(0.04, 0.4), width: `${(OPENING.length / 280) * 100}%` }} />
            </span>
            <span className="text-xs tabular-nums text-foreground/65">
              <span data-count={OPENING.length} data-from="0.04" data-to="0.4">{OPENING.length}</span> / 280
            </span>
          </div>
        </article>

        <ul className="mt-3 grid w-full gap-2.5 sm:mt-6 sm:grid-cols-3 sm:gap-4">
          {BRANCHES.map((b) => (
            <li
              key={b.letter}
              className="kn kn-fly rounded-2xl bg-card p-3.5 shadow-xl shadow-foreground/10 ring-1 ring-foreground/5 sm:p-5"
              style={{ ...k(b.at[0], b.at[1]), ...(b.fly as CSSProperties) }}
            >
              <Byline letter={b.letter} handle={b.handle} badge={b.badge} />
              <p className="mt-1.5 line-clamp-2 font-book text-[14px] leading-[1.5] sm:mt-2.5 sm:line-clamp-none sm:text-[17px] sm:leading-[1.55]">{b.text}</p>
            </li>
          ))}
        </ul>

        <p className="kn kn-rise mt-4 text-center text-sm font-medium text-foreground/75 sm:mt-7 sm:text-lg" style={k(0.88, 0.97)}>
          Three ideas. Only one becomes the story.
        </p>
      </div>
    </Scene>
  );
}

/* ---------- 2 · Vote ---------- */

function VoteScene() {
  return (
    <Scene len="340svh" label="Vote" numeral="2" numeralClass="text-kn-sun opacity-40!" wash="bg-[color-mix(in_oklab,var(--kn-sun)_16%,var(--background))]">
      <Kicker n={2} label="Vote" className="bg-kn-sun text-foreground" />
      <SwapHeadline
        at={0.7}
        first={<>Every round is <em className="rounded-xl bg-kn-sun px-[0.18em]">a race.</em></>}
        second={<>The winner <em className="rounded-xl bg-kn-sun px-[0.18em]">becomes the story.</em></>}
      />
      <p className="relative z-10 mt-2 text-sm text-foreground/70 sm:mt-4 sm:text-lg">Readers pick what happens next. Voting is free.</p>

      <div className="relative z-10 mt-5 w-full max-w-[680px] sm:mt-9">
        <div data-testid="vote-board" className="rounded-[28px] bg-card p-4 shadow-2xl shadow-kn-sun/40 ring-1 ring-foreground/5 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em]">
              <span aria-hidden className="relative grid size-2.5 place-items-center">
                <span className="kn absolute inset-0 rounded-full bg-kn-coral motion-safe:animate-ping" style={{ ...k(0.7, 0.75), opacity: "calc(1 - var(--e))" }} />
                <span className="relative size-2.5 rounded-full bg-kn-coral" />
              </span>
              <span className="grid">
                <span className="kn col-start-1 row-start-1 motion-reduce:hidden" style={{ ...k(0.7, 0.75), opacity: "calc(1 - var(--e))" }}>Round live</span>
                <span className="kn kn-fade col-start-1 row-start-1" style={k(0.74, 0.79)}>Round over</span>
              </span>
            </p>
            <p className="flex items-center gap-2.5">
              <svg aria-hidden viewBox="0 0 40 40" className="size-9 -rotate-90 sm:size-11">
                <circle cx="20" cy="20" r="16" fill="none" strokeWidth="5" className="stroke-foreground/10" />
                <circle cx="20" cy="20" r="16" fill="none" strokeWidth="5" strokeLinecap="round" pathLength={1} strokeDasharray={1} className="stroke-kn-coral" style={{ ...k(0.08, 0.7), strokeDashoffset: "var(--k)" }} />
              </svg>
              <span className="font-serif text-3xl tabular-nums leading-none sm:text-5xl" data-count="272" data-format="clock" data-from="0.08" data-to="0.7">00:00</span>
              <span className="sr-only">left on the clock</span>
            </p>
          </div>

          <ol className="mt-4 space-y-1.5 sm:mt-6 sm:space-y-2.5">
            {LANES.map((lane, i) => {
              const winner = i === 0;
              return (
                <li key={lane.letter} className="relative rounded-2xl px-2.5 py-2.5 sm:px-4 sm:py-3.5">
                  {winner && (
                    <>
                      <span aria-hidden className="kn kn-fade absolute inset-0 rounded-2xl bg-kn-sun/30 ring-2 ring-kn-sun" style={k(0.72, 0.8)} />
                      <span
                        className="kn kn-fly absolute -top-3.5 left-[46%] z-10 rounded-md border-2 border-kn-coral bg-card px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.22em] text-kn-coral sm:text-sm"
                        style={{ ...k(0.76, 0.84), ["--fs" as string]: "2.8", ["--rest" as string]: "-7deg" }}
                      >
                        Canon
                      </span>
                      <span aria-hidden className="pointer-events-none absolute right-10 top-1/2 z-10">
                        {BURST.map(([x, y], n) => (
                          <Star
                            key={n}
                            className="kn kn-burst absolute size-4 fill-kn-sun text-kn-sun sm:size-6"
                            style={{ ...k(0.74, 0.94), ["--fx" as string]: `${x}px`, ["--fy" as string]: `${y}px` }}
                          />
                        ))}
                      </span>
                    </>
                  )}
                  <div
                    className="kn relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 sm:gap-4"
                    style={winner ? undefined : { ...k(0.72, 0.82), opacity: "calc(1 - var(--e) * 0.6)" }}
                  >
                    <span className={cn("grid size-8 place-items-center rounded-full text-sm font-bold sm:size-10", lane.badge)}>{lane.letter}</span>
                    <div className="min-w-0">
                      <p className="truncate text-xs text-foreground/65 sm:text-sm">@{lane.handle}</p>
                      <div aria-hidden className="mt-1.5 h-3 rounded-full bg-foreground/8 sm:h-4">
                        <div className={cn("kn-bar h-full rounded-full", lane.fill)} style={{ ...k(lane.at[0], lane.at[1]), width: lane.width }} />
                      </div>
                    </div>
                    <p className="min-w-[3.4ch] text-right leading-none">
                      <span className="font-serif text-3xl tabular-nums sm:text-5xl" data-count={lane.votes} data-from={lane.at[0]} data-to={lane.at[1]}>{lane.votes}</span>
                      <span className="block text-[10px] uppercase tracking-widest text-foreground/65">votes</span>
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <p className="kn kn-rise mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center text-sm font-medium sm:mt-6 sm:text-lg" style={k(0.87, 0.97)}>
          Backed the winner? You collect stars.
          <span className="inline-flex items-center gap-1 rounded-full bg-foreground px-3 py-1 font-serif text-lg tabular-nums leading-none text-kn-sun sm:text-2xl">
            <span data-count="25" data-format="plus" data-from="0.88" data-to="0.99">+25</span>
            <Star aria-label="stars" className="size-4 fill-current" />
          </span>
        </p>
      </div>
    </Scene>
  );
}

/* ---------- 3 · Watch ---------- */

function WatchScene() {
  return (
    <Scene len="360svh" label="Watch" numeral="3" numeralClass="text-kn-teal" wash="bg-[color-mix(in_oklab,var(--kn-teal)_11%,var(--background))]">
      <Kicker n={3} label="Watch" className="bg-kn-teal text-background" />
      <SwapHeadline
        at={0.26}
        first={<>The winning lines…</>}
        second={<>…come to life <em className="text-kn-teal">on screen.</em></>}
      />

      <div className="relative z-10 mt-5 w-full max-w-[860px] sm:mt-9">
        <div className="mx-auto grid place-items-center" style={{ width: "min(100%, calc((100svh - 470px) * 16 / 9))" }}>
          <figure
            data-testid="film-frame"
            className="kn relative col-start-1 row-start-1 aspect-video w-full overflow-hidden rounded-[20px] shadow-2xl shadow-kn-teal/30 sm:rounded-[28px]"
            style={{ ...k(0.32, 0.6), opacity: "min(1, calc(var(--e) * 3))", clipPath: "inset(calc((1 - var(--e)) * 34%) calc((1 - var(--e)) * 28%) round 24px)" }}
          >
            <img
              src={film.url}
              alt="A roadside motel at dusk with a neon sign and a vintage car glowing from the back seat"
              width={1600}
              height={900}
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
              style={{ transform: "scale(calc(1.3 - var(--e) * 0.3))" }}
            />
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-foreground/85 to-transparent" />
            <p className="kn kn-fade absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-background/90 px-3 py-1 text-[11px] font-semibold sm:left-5 sm:top-5 sm:text-sm" style={k(0.5, 0.6)}>
              <Play className="size-3 fill-current sm:size-3.5" /> Short film
            </p>
            <figcaption className="kn kn-rise absolute inset-x-0 bottom-4 px-5 text-center font-book text-[13px] italic leading-snug text-background sm:bottom-8 sm:text-xl lg:bottom-14" style={k(0.56, 0.68)}>
              “{WINNING}”
            </figcaption>
            <span aria-hidden className="kn-bar absolute inset-x-0 bottom-0 h-1 bg-kn-sun" style={k(0.6, 1)} />
          </figure>

          <article
            aria-label="Winning drop"
            className="kn relative col-start-1 row-start-1 w-[88%] max-w-[460px] rounded-3xl bg-card p-4 shadow-2xl shadow-foreground/15 ring-1 ring-foreground/5 sm:p-7"
            style={{ ...k(0.3, 0.44), opacity: "calc(1 - var(--e))", transform: "scale(calc(1 + var(--e) * 0.12))" }}
          >
            <Byline letter="A" handle="marlowe" badge="bg-kn-coral text-background" />
            <p className="mt-2 font-book text-[15px] leading-[1.55] sm:mt-3 sm:text-xl">{WINNING}</p>
            <p className="mt-3 inline-block -rotate-3 rounded-md border-2 border-kn-coral px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.22em] text-kn-coral">Canon</p>
          </article>
        </div>

        <ul className="kn relative mt-4 flex justify-center gap-2.5 sm:mt-6 sm:gap-5 lg:-mt-6" style={{ ...k(0.62, 0.9), transform: "translate3d(calc((1 - var(--e)) * 115vw), 0, 0)" }}>
          {PANELS.map((panel, i) => (
            <li key={panel.src} className="w-[31%] max-w-[170px]" style={{ transform: `rotate(${panel.rest})` }}>
              <img
                src={panel.src}
                alt={panel.alt}
                width={800}
                height={600}
                loading="lazy"
                decoding="async"
                className="aspect-4/3 w-full rounded-xl object-cover shadow-xl shadow-foreground/20 ring-[3px] ring-card sm:rounded-2xl sm:ring-[5px]"
              />
              <p className="mt-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-foreground/65 sm:text-xs">Panel {i + 1}</p>
            </li>
          ))}
        </ul>

        <p className="kn kn-rise mt-3 text-center text-sm font-medium text-foreground/75 sm:mt-5 sm:text-lg" style={k(0.9, 0.98)}>
          Illustrated and filmed by the community.
        </p>
      </div>
    </Scene>
  );
}

/* ---------- Your turn ---------- */

const RECAP = [
  { icon: PenLine, label: "Write", tone: "bg-kn-coral text-background", fly: { "--fx": "-40vw", "--fr": "-30deg" } },
  { icon: Check, label: "Vote", tone: "bg-kn-sun text-foreground", fly: { "--fy": "-50vh", "--fr": "20deg" } },
  { icon: Clapperboard, label: "Watch", tone: "bg-kn-teal text-background", fly: { "--fx": "40vw", "--fr": "30deg" } },
] as const;

function Finale() {
  return (
    <section data-scene="enter" className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-5 py-24 text-center">
      <ul className="flex items-center gap-3 sm:gap-5">
        {RECAP.map((r, i) => (
          <li key={r.label} className="kn kn-fly" style={{ ...k(0.25 + i * 0.08, 0.8 + i * 0.08), ...(r.fly as CSSProperties) }}>
            <span className={cn("grid size-16 place-items-center rounded-[22px] shadow-xl shadow-foreground/15 sm:size-24 sm:rounded-[30px]", r.tone)}>
              <r.icon aria-hidden className="size-7 sm:size-10" strokeWidth={1.75} />
            </span>
            <span className="mt-2 block text-xs font-semibold uppercase tracking-[0.2em] text-foreground/70">{r.label}</span>
          </li>
        ))}
      </ul>
      <h2 className="kn kn-rise mt-9 font-serif text-[72px] leading-[0.95] tracking-tight sm:text-9xl" style={k(0.45, 0.9)}>
        Your <em>turn.</em>
      </h2>
      <p className="kn kn-rise mt-5 text-base text-foreground/70 sm:text-xl" style={k(0.55, 0.95)}>
        Free to read. Free to vote. Written by everyone.
      </p>
      <div className="kn kn-rise mt-9 flex w-full max-w-sm flex-col gap-3 sm:w-auto sm:max-w-none sm:flex-row" style={k(0.62, 1)}>
        <Link to="/" className="inline-flex items-center justify-center gap-2 rounded-full bg-foreground px-8 py-4 text-base font-semibold text-background transition-transform hover:scale-[1.03]">
          Explore stories <ArrowRight className="size-4" />
        </Link>
        <Link to="/create" className="inline-flex items-center justify-center rounded-full px-8 py-4 text-base font-semibold ring-1 ring-foreground/30 transition-colors hover:bg-foreground hover:text-background">
          Start a story
        </Link>
      </div>
    </section>
  );
}
