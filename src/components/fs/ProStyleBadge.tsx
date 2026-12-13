import { Crown } from "lucide-react";

export function ProStyleBadge() {
  return (
    <span
      aria-label="Pro style"
      title="Pro-exclusive art style"
      className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-accent/50 px-1 py-px text-[7px] font-semibold leading-3 tracking-[0.08em] text-accent"
    >
      <Crown aria-hidden="true" className="size-2.5" />
      PRO
    </span>
  );
}
