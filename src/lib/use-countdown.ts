import { useEffect, useState } from "react";

export type CountdownPhase = "live" | "closing-soon" | "closed" | "pending";

export type Countdown = {
  d: number;
  h: number;
  m: number;
  s: number;
  totalMs: number;
  phase: CountdownPhase;
  label: string;
};

const PENDING: Countdown = { d: 0, h: 0, m: 0, s: 0, totalMs: 0, phase: "pending", label: "—" };

function compute(target: number, now: number): Countdown {
  const ms = Math.max(0, target - now);
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const phase: CountdownPhase = ms === 0 ? "closed" : ms < 3600_000 ? "closing-soon" : "live";
  let label = "";
  if (ms === 0) label = "closed";
  else if (d > 0) label = `${d}d ${h}h`;
  else if (h > 0) label = `${h}h ${String(m).padStart(2, "0")}m`;
  else if (m > 0) label = `${m}m ${String(s).padStart(2, "0")}s`;
  else label = `${s}s`;
  return { d, h, m, s, totalMs: ms, phase, label };
}

export function useCountdown(targetIso: string | undefined): Countdown {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (!targetIso) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  if (now === null || !targetIso) return PENDING;
  return compute(new Date(targetIso).getTime(), now);
}
