import { openingSubmissions, seasons } from "@/lib/mock-story";
import { PendingProposal } from "./PendingProposal";

export function SeasonUpcoming({ seasonId }: { seasonId: string }) {
  const season = seasons.find((s) => s.id === seasonId);
  if (!season) return null;

  return (
    <section className="space-y-10">
      <header className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-foreground/35 tabular-nums">
            s{season.number}
          </span>
          <span className="text-[10px] text-foreground/40 lowercase border border-dashed border-foreground/20 rounded-full px-1.5 py-px">
            upcoming
          </span>
        </div>
        <h2 className="font-serif text-4xl lowercase leading-tight text-pretty">
          {season.title}
        </h2>
        <p className="font-serif text-base text-foreground/60 leading-relaxed text-pretty">
          a coastal town wakes to find the tide flowing the wrong direction. the preacher is missing. the radio only plays hymns from a station that doesn't exist.
        </p>
        <div className="flex items-center gap-3 pt-1">
          <span className="text-[11px] text-accent lowercase tabular-nums">opens in 6d 04h</span>
          <span className="text-[10px] text-foreground/30">·</span>
          <span className="text-[11px] text-foreground/40 lowercase tabular-nums">
            {openingSubmissions.length} opening lines submitted
          </span>
        </div>
      </header>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-[10px] tracking-widest text-foreground/30 uppercase">
            opening line submissions
          </span>
          <span className="text-[10px] text-foreground/30 lowercase">pre-launch</span>
        </div>

        {openingSubmissions.map((p) => (
          <PendingProposal key={p.id} proposal={p} storyId={seasonId} storyTitle={season.title} />
        ))}


        <button className="w-full mt-2 py-3 rounded-2xl ring-1 ring-dashed ring-foreground/15 text-[12px] text-foreground/50 hover:text-foreground hover:ring-foreground/30 lowercase transition-colors">
          + submit an opening line
        </button>
      </div>
    </section>
  );
}
