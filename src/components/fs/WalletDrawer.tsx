import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useFsUi } from "./FsUiContext";
import { sparkline, type WalletRow } from "@/lib/mock-wallet";
import { useWallet } from "@/lib/use-wallet";
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { Sparkles, Coins } from "lucide-react";

const TABS = [
  { id: "staked", label: "staked" },
  { id: "earned", label: "earned" },
  { id: "history", label: "history" },
] as const;

type TabId = (typeof TABS)[number]["id"];

// Animate a number from `from` to `to` over `dur` ms, with cubic ease-out.
function useAnimatedNumber(target: number, dur = 700) {
  const [value, setValue] = useState(target);
  const prev = useRef(target);
  useEffect(() => {
    const from = prev.current;
    const delta = target - from;
    if (delta === 0) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(from + delta * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
      else prev.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, dur]);
  return value;
}

export function WalletDrawer() {
  const { walletOpen, closeWallet, addNotification } = useFsUi();
  const { ledger, balance, pending, lifetimeEarned, winRate, settleRound } = useWallet();
  const [tab, setTab] = useState<TabId>("staked");

  const staked = ledger.filter((r) => r.status === "active");
  const earned = ledger.filter((r) => r.status === "earned" || r.status === "won");
  const history = ledger;
  const rows: WalletRow[] = tab === "staked" ? staked : tab === "earned" ? earned : history;

  // Track previously seen row ids so newly added/settled rows can animate in.
  const seenIds = useRef<Set<string>>(new Set(ledger.map((r) => r.id)));
  const [recent, setRecent] = useState<Set<string>>(new Set());
  // Track recently settled rows (status changed from active → earned/lost) for a flash effect.
  const prevStatus = useRef<Map<string, WalletRow["status"]>>(
    new Map(ledger.map((r) => [r.id, r.status])),
  );
  const [settledFlash, setSettledFlash] = useState<Set<string>>(new Set());

  useEffect(() => {
    const justAdded: string[] = [];
    const justSettled: string[] = [];
    ledger.forEach((r) => {
      if (!seenIds.current.has(r.id)) {
        justAdded.push(r.id);
        seenIds.current.add(r.id);
      }
      const prev = prevStatus.current.get(r.id);
      if (prev === "active" && (r.status === "earned" || r.status === "lost" || r.status === "won")) {
        justSettled.push(r.id);
      }
      prevStatus.current.set(r.id, r.status);
    });
    if (justAdded.length) {
      setRecent((s) => new Set([...s, ...justAdded]));
      const t = setTimeout(
        () => setRecent((s) => {
          const next = new Set(s);
          justAdded.forEach((id) => next.delete(id));
          return next;
        }),
        1400,
      );
      return () => clearTimeout(t);
    }
    if (justSettled.length) {
      setSettledFlash((s) => new Set([...s, ...justSettled]));
      const t = setTimeout(
        () => setSettledFlash((s) => {
          const next = new Set(s);
          justSettled.forEach((id) => next.delete(id));
          return next;
        }),
        1600,
      );
      return () => clearTimeout(t);
    }
  }, [ledger]);

  const animatedBalance = useAnimatedNumber(balance);
  const animatedEarned = useAnimatedNumber(lifetimeEarned, 900);

  // "settle" a single active stake (prototype: 70% win / 30% lose) and fire a notification.
  const settleOne = (row: WalletRow) => {
    if (!row.storyId || !row.branchId) return;
    const win = Math.random() < 0.7;
    settleRound(row.storyId, win ? row.branchId : `__other_${Date.now()}`);
    addNotification({
      type: win ? "stake_won" : "stake_lost",
      storyId: row.storyId,
      text: win
        ? `your stake on a beat won. +${row.amount * 2} ★ returned.`
        : `the round closed without you. -${row.amount} ★.`,
    });
  };

  return (
    <Drawer open={walletOpen} onOpenChange={(o) => !o && closeWallet()}>
      <DrawerContent className="bg-background border-foreground/5 sm:max-w-[480px] sm:mx-auto">
        <DrawerHeader className="sr-only">
          <DrawerTitle>wallet</DrawerTitle>
        </DrawerHeader>
        <div className="px-6 pb-8 pt-2 max-h-[80vh] overflow-y-auto">
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="text-[10px] tracking-widest text-foreground/30 uppercase">balance</div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-serif text-4xl tabular-nums">
                  {animatedBalance.toLocaleString()}
                </span>
                <span className="text-accent text-sm">★</span>
              </div>
            </div>
            <Sparkline values={sparkline} />
          </div>

          <div className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-foreground/5">
            <SummaryStat label="pending" value={`${pending} ★`} />
            <SummaryStat label="earned" value={`${animatedEarned} ★`} />
            <SummaryStat label="win rate" value={`${winRate}%`} />
          </div>

          <div className="mt-6 flex gap-1 p-1 rounded-full ring-1 ring-foreground/5 bg-foreground/[0.02] w-fit">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "px-3 py-1 rounded-full text-[11px] lowercase transition-colors",
                  tab === t.id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-foreground/50 hover:text-foreground/80",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-2">
            {rows.length === 0 ? (
              <EmptyTab tab={tab} onClose={closeWallet} />
            ) : (
              rows.map((r) => (
                <WalletRowItem
                  key={r.id}
                  row={r}
                  recent={recent.has(r.id)}
                  flash={settledFlash.has(r.id)}
                  onNavigate={closeWallet}
                  onSettle={tab === "staked" ? settleOne : undefined}
                />
              ))
            )}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-serif text-lg text-foreground/85 tabular-nums">{value}</div>
      <div className="text-[10px] text-foreground/40 lowercase mt-0.5">{label}</div>
    </div>
  );
}

function EmptyTab({ tab, onClose }: { tab: TabId; onClose: () => void }) {
  const copy =
    tab === "staked"
      ? "no active stakes — back a proposal to start."
      : tab === "earned"
        ? "nothing earned yet. wait for a round to settle."
        : "your ledger is empty.";
  return (
    <div className="py-10 text-center text-[12px] text-foreground/40 lowercase space-y-3">
      <p>{copy}</p>
      <Link
        to="/"
        onClick={onClose}
        className="inline-block px-3 py-1.5 rounded-full ring-1 ring-foreground/15 hover:ring-foreground/30 text-foreground/70"
      >
        browse stories →
      </Link>
    </div>
  );
}

function statusStyle(s: WalletRow["status"]) {
  switch (s) {
    case "active":
      return "text-accent bg-accent/10";
    case "won":
    case "earned":
      return "text-emerald-700 bg-emerald-100/60";
    case "lost":
    case "refunded":
      return "text-foreground/40 bg-foreground/5";
  }
}

function WalletRowItem({
  row,
  recent,
  flash,
  onNavigate,
  onSettle,
}: {
  row: WalletRow;
  recent?: boolean;
  flash?: boolean;
  onNavigate: () => void;
  onSettle?: (row: WalletRow) => void;
}) {
  const positive = row.status === "earned" || row.status === "won";
  const inner = (
    <div
      className={cn(
        "relative p-3 rounded-xl ring-1 ring-foreground/5 bg-foreground/[0.015] flex items-center gap-3 hover:ring-foreground/15 transition-all overflow-hidden",
        recent && "animate-in slide-in-from-top-2 fade-in duration-500 ring-accent/40 bg-accent/[0.04]",
        flash && "ring-emerald-400/40 bg-emerald-50/40",
      )}
    >
      {/* settled-flash sweep */}
      {flash && (
        <span
          aria-hidden
          className="absolute inset-0 bg-gradient-to-r from-transparent via-accent/15 to-transparent animate-[settlement-sweep_1.2s_ease-out_forwards] pointer-events-none"
        />
      )}
      <div className="flex-1 min-w-0">
        <p className="font-serif text-[13px] leading-snug text-foreground/75 truncate">
          {row.text}
        </p>
        <div className="flex items-center gap-2 mt-1">
          <span
            className={cn(
              "px-1.5 py-px rounded-full text-[9px] lowercase",
              statusStyle(row.status),
            )}
          >
            {row.status}
          </span>
          <span className="text-[10px] text-foreground/35 lowercase">{row.when}</span>
          {onSettle && row.status === "active" && (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onSettle(row);
              }}
              className="ml-auto text-[10px] text-accent/80 hover:text-accent lowercase inline-flex items-center gap-1"
            >
              <Coins className="size-2.5" />
              settle now
            </button>
          )}
        </div>
      </div>
      <div
        className={cn(
          "font-serif text-base tabular-nums shrink-0 relative",
          positive ? "text-emerald-700" : "text-foreground/70",
        )}
      >
        {positive ? "+" : ""}
        {row.amount} ★
        {flash && positive && (
          <span
            aria-hidden
            className="absolute -top-3 right-0 text-[10px] text-emerald-600 font-sans animate-[settlement-float_1.4s_ease-out_forwards] pointer-events-none inline-flex items-center gap-0.5"
          >
            <Sparkles className="size-2.5" />
            +{row.amount}
          </span>
        )}
      </div>
    </div>
  );

  if (!row.storyId) return inner;
  return (
    <Link to="/s/$storyId" params={{ storyId: row.storyId }} onClick={onNavigate} className="block">
      {inner}
    </Link>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const w = 80;
  const h = 32;
  const step = w / (values.length - 1);
  const points = values
    .map((v, i) => `${i * step},${h - ((v - min) / range) * h}`)
    .join(" ");
  return (
    <svg width={w} height={h} className="opacity-70">
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        className="text-accent"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
