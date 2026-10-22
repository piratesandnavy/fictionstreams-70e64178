import type { Alternate } from "@/lib/mock-story";
import { AuthorLink } from "./AuthorLink";

export function BranchAlternates({ items }: { items: Alternate[] }) {
  return (
    <div className="mt-4 pl-4 border-l border-foreground/10 space-y-3 animate-in fade-in slide-in-from-top-1 duration-300">
      <div className="text-[10px] tracking-widest text-foreground/30 uppercase">
        what could have been
      </div>
      {items.map((a) => (
        <div key={a.id} className="space-y-1">
          <p className="font-serif text-sm leading-relaxed text-foreground/55 line-through decoration-foreground/10">
            {a.text}
          </p>
          <div className="flex items-center gap-2 text-[10px] text-foreground/35 lowercase">
            <AuthorLink handle={a.author} />
            <span>·</span>
            <span className="tabular-nums">{a.votePct}% voted</span>
          </div>
        </div>
      ))}
    </div>
  );
}
