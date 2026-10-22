import type { SupabaseClient } from "@supabase/supabase-js";

export type WalletStatus = "active" | "won" | "lost" | "earned";

export type LedgerRow = {
  id: string;
  text: string;
  amount: number;
  status: WalletStatus;
  when: string;
  storyId?: string;
  branchId?: string;
};

export type WalletState = {
  balance: number;
  pending: number;
  lifetimeEarned: number;
  lifetimeLost: number;
  winRate: number;
  ledger: LedgerRow[];
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d === 1) return "yesterday";
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}

export async function fetchWalletState(
  supabase: SupabaseClient,
  userId: string,
): Promise<WalletState> {
  const [walletRes, stakesRes] = await Promise.all([
    supabase
      .from("wallet_balances")
      .select("available,pending,total_won,total_lost")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("stakes")
      .select("id,story_id,branch_id,amount,status,payout,created_at,settled_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  const w = walletRes.data ?? { available: 0, pending: 0, total_won: 0, total_lost: 0 };
  const stakes = stakesRes.data ?? [];

  // Hydrate branch text
  const branchIds = Array.from(new Set(stakes.map((s) => s.branch_id)));
  let branchText: Record<string, string> = {};
  if (branchIds.length) {
    const { data: branches } = await supabase
      .from("branches")
      .select("id,text")
      .in("id", branchIds);
    branchText = Object.fromEntries((branches ?? []).map((b) => [b.id, b.text]));
  }

  const ledger: LedgerRow[] = stakes.map((s) => {
    const status: WalletStatus =
      s.status === "pending" ? "active" : s.status === "won" ? "earned" : s.status === "lost" ? "lost" : "active";
    return {
      id: s.id,
      text: branchText[s.branch_id] ?? "—",
      amount: status === "earned" ? Number(s.payout ?? s.amount) : Number(s.amount),
      status,
      when: timeAgo(s.settled_at ?? s.created_at),
      storyId: s.story_id,
      branchId: s.branch_id,
    };
  });

  const settled = stakes.filter((s) => s.status === "won" || s.status === "lost");
  const wins = settled.filter((s) => s.status === "won").length;
  const winRate = settled.length === 0 ? 0 : Math.round((wins / settled.length) * 100);

  return {
    balance: Number(w.available),
    pending: Number(w.pending),
    lifetimeEarned: Number(w.total_won),
    lifetimeLost: Number(w.total_lost),
    winRate,
    ledger,
  };
}
