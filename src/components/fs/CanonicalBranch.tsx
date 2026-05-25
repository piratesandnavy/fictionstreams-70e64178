import { useState } from "react";
import type { Branch } from "@/lib/mock-story";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { AuthorLink } from "./AuthorLink";
import { BranchAlternates } from "./BranchAlternates";

const weightClass: Record<Branch["weight"], string> = {
  high: "text-3xl leading-tight opacity-100",
  mid: "text-xl leading-relaxed opacity-85",
  low: "text-base leading-relaxed opacity-70",
};

export function CanonicalBranch({ branch }: { branch: Branch }) {
  const [open, setOpen] = useState(false);
  const hasAlts = (branch.alternates?.length ?? 0) > 0;

  return (
    <article className="group">
      <button
        onClick={() => hasAlts && setOpen((o) => !o)}
        className={cn(
          "block w-full text-left",
          hasAlts && "cursor-pointer",
        )}
      >
        <p
          className={cn(
            "font-serif text-pretty transition-all duration-500",
            weightClass[branch.weight],
          )}
        >
          {branch.text}
        </p>
      </button>

      <div className="mt-3 flex items-center gap-3">
        <span className="text-[10px] text-foreground/30 lowercase">
          {branch.stakes} staked
        </span>
        <span className="text-[10px] text-foreground/30 lowercase">
          by <AuthorLink handle={branch.author} className="text-foreground/40" />
        </span>
        {hasAlts && (
          <button
            onClick={() => setOpen((o) => !o)}
            className="ml-auto flex items-center gap-1 text-[10px] text-foreground/35 hover:text-foreground/70 lowercase"
          >
            {branch.alternates!.length} alt{branch.alternates!.length > 1 ? "s" : ""}
            <ChevronDown className={cn("size-3 transition-transform", open && "rotate-180")} />
          </button>
        )}
      </div>

      {open && hasAlts && <BranchAlternates items={branch.alternates!} />}
    </article>
  );
}
