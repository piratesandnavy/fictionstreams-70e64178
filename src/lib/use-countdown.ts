import { useEffect, useState } from "react";

export type CountdownPhase = "live" | "closing-soon" | "closed";

export type Countdown = {
  d: number;
  h: number;
  m: number;
  s: number;
  totalMs: number;
  phase: CountdownPhase;
  label: string;
};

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
  const target = targetIso ? new Date(targetIso).getTime() : 0;
  const [now, setNow] = useState(() => (typeof window === "undefined" ? target : Date.now()));

  useEffect(() => {
    if (!targetIso) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  return compute(target, now);
}
