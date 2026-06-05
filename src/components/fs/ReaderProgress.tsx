type Props = {
  current: number; // 0-based beat index
  total: number;
};

export function ReaderProgress({ current, total }: Props) {
  const pct = total === 0 ? 0 : Math.min(100, Math.max(0, ((current + 1) / total) * 100));
  return (
    <div className="h-[2px] w-full bg-foreground/5">
      <div
        className="h-full bg-foreground/55 transition-[width] duration-300 ease-out"
        style={{ width: `${pct}%` }}
        aria-hidden
      />
    </div>
  );
}

export function readerCounterLabel({
  current,
  total,
  remainingWords,
}: {
  current: number;
  total: number;
  remainingWords: number;
}) {
  const minutes = Math.max(1, Math.round(remainingWords / 230));
  const beat = total === 0 ? 0 : Math.min(total, current + 1);
  return `beat ${beat} / ${total} · ~${minutes} min left`;
}
