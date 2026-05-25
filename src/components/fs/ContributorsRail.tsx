import { contributors } from "@/lib/mock-story";

export function ContributorsRail() {
  return (
    <section className="flex items-center gap-4 overflow-x-auto no-scrollbar pb-2 -mx-1 px-1">
      {contributors.map((c) => (
        <div key={c.handle} className="shrink-0 flex items-center gap-2">
          <div
            className={`size-6 rounded-full ${c.hue} outline-1 -outline-offset-1 outline-black/5`}
          />
          <span className="text-[11px] text-foreground/50 lowercase">{c.handle}</span>
        </div>
      ))}
    </section>
  );
}
