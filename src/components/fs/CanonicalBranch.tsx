import type { Branch } from "@/lib/mock-story";

const weightClass: Record<Branch["weight"], string> = {
  high: "text-3xl leading-tight opacity-100",
  mid: "text-xl leading-relaxed opacity-85",
  low: "text-base leading-relaxed opacity-70",
};

export function CanonicalBranch({ branch }: { branch: Branch }) {
  return (
    <article className="group">
      <p
        className={`font-serif text-pretty transition-all duration-500 ${weightClass[branch.weight]}`}
      >
        {branch.text}
      </p>
      <div className="mt-3 flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
        <span className="text-[10px] text-foreground/30 lowercase">
          {branch.stakes} staked
        </span>
        <span className="text-[10px] text-foreground/30 lowercase">
          branch by {branch.author}
        </span>
      </div>
    </article>
  );
}
