import { ArrowDownLeft, ArrowUpRight, Plus, Star } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/lib/use-wallet";

export function ProfileWallet({ earnings, unlocks, activity, onTopUp }: {
  earnings: number; unlocks: number;
  activity: { id: string; amount: number; date: string; label: string }[]; onTopUp: () => void;
}) {
  const wallet = useWallet();
  const active = wallet.ledger.filter((row) => row.status === "active");
  return <div>
    <div className="grid grid-cols-2 gap-5 border-b border-border pb-6 sm:grid-cols-4">
      {[{ label: "Available stars", value: wallet.balance }, { label: "In active rounds", value: wallet.pending },
        { label: "Producer earnings", value: earnings }, { label: "Reader unlocks", value: unlocks }].map((stat) => <div key={stat.label}>
          <p className="text-xs text-muted-foreground">{stat.label}</p><p className="mt-2 font-serif text-3xl tabular-nums">{wallet.isLoading ? "—" : stat.value.toLocaleString()}</p>
        </div>)}
    </div>
    <Button className="my-6" onClick={onTopUp}><Plus />Add stars</Button>
    <h3 className="font-serif text-2xl">Active positions</h3>
    {!active.length ? <p className="mt-3 text-sm text-muted-foreground">No stars in open rounds.</p> : <ul className="mt-3 divide-y divide-border">{active.map((row) => <li key={row.id} className="flex items-start justify-between gap-4 py-3 text-sm">
      {row.storyId ? <Link className="line-clamp-2 font-serif text-lg" to="/s/$storyId/read" params={{ storyId: row.storyId }}>{row.text}</Link> : <p className="line-clamp-2">{row.text}</p>}
      <span className="shrink-0 tabular-nums">{row.amount} ★</span>
    </li>)}</ul>}
    <h3 className="mt-8 font-serif text-2xl">Activity</h3>
    <ul className="mt-3 divide-y divide-border">
      {activity.map((row) => <li key={row.id} className="flex items-center gap-3 py-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">{row.amount > 0 ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}</span>
        <div className="flex-1"><p className="text-sm">{row.label}</p><p className="mt-1 text-[11px] text-muted-foreground">{new Date(row.date).toLocaleDateString()}</p></div>
        <span className="text-sm tabular-nums">{row.amount > 0 ? "+" : ""}{row.amount} ★</span>
      </li>)}
      {wallet.ledger.filter((row) => row.status !== "active").slice(0, 30).map((row) => <li key={row.id} className="flex items-start gap-3 py-3">
        <Star className="mt-1 size-4 shrink-0 text-muted-foreground" /><div className="min-w-0 flex-1"><p className="text-sm capitalize">{row.status}</p><p className="line-clamp-1 text-xs text-muted-foreground">{row.text}</p><p className="mt-1 text-[11px] text-muted-foreground">{row.when}</p></div><span className="text-sm tabular-nums">{row.amount} ★</span>
      </li>)}
    </ul>
    {!activity.length && !wallet.ledger.length && <p className="mt-3 text-sm text-muted-foreground">No wallet activity yet.</p>}
  </div>;
}