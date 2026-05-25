import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useFsUi } from "./FsUiContext";
import { walletBalance, sparkline, staked, earned, history, type WalletRow } from "@/lib/mock-wallet";
import { useState } from "react";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "staked", label: "staked" },
  { id: "earned", label: "earned" },
  { id: "history", label: "history" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function WalletDrawer() {
  const { walletOpen, closeWallet } = useFsUi();
  const [tab, setTab] = useState<TabId>("staked");

  const rows: WalletRow[] = tab === "staked" ? staked : tab === "earned" ? earned : history;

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
                <span className="font-serif text-4xl tabular-nums">{walletBalance.toLocaleString()}</span>
                <span className="text-accent text-sm">★</span>
              </div>
            </div>
            <Sparkline values={sparkline} />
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
              <div className="text-[12px] text-foreground/40 lowercase py-8 text-center">nothing here yet.</div>
            ) : (
              rows.map((r) => <WalletRowItem key={r.id} row={r} />)
            )}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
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
      return "text-foreground/40 bg-foreground/5";
  }
}

function WalletRowItem({ row }: { row: WalletRow }) {
  const positive = row.status === "earned" || row.status === "won";
  return (
    <div className="p-3 rounded-xl ring-1 ring-foreground/5 bg-foreground/[0.015] flex items-center gap-3">
      <div className="flex-1 min-w-0">
        <p className="font-serif text-[13px] leading-snug text-foreground/75 truncate">{row.text}</p>
        <div className="flex items-center gap-2 mt-1">
          <span className={cn("px-1.5 py-px rounded-full text-[9px] lowercase", statusStyle(row.status))}>
            {row.status}
          </span>
          <span className="text-[10px] text-foreground/35 lowercase">{row.when}</span>
        </div>
      </div>
      <div className={cn("font-serif text-base tabular-nums shrink-0", positive ? "text-emerald-700" : "text-foreground/70")}>
        {positive ? "+" : ""}
        {row.amount} ★
      </div>
    </div>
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
