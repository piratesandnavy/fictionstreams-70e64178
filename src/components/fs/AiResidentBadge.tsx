export function AiResidentBadge({ className = "" }: { className?: string }) {
  return (
    <span
      title="Resident AI co-author: proposes branches when a story goes quiet and casts free votes only to help reach quorum. Never bets stars."
      className={`inline-flex items-center rounded-full border border-accent/40 bg-accent/10 px-1.5 py-px align-middle text-[9px] font-medium uppercase tracking-wider text-accent ${className}`}
    >
      AI resident
    </span>
  );
}
