import { useCallback, useMemo } from "react";
import { useLocalState } from "./use-local-state";
import { seededLedger, STARTING_BALANCE, type WalletRow } from "./mock-wallet";

const LEDGER_KEY = "fs_wallet_v1";

export type StakeInput = {
  storyId: string;
  branchId: string;
  beatText: string;
  amount: number;
};

export function useWallet() {
  const [ledger, setLedger] = useLocalState<WalletRow[]>(LEDGER_KEY, seededLedger);

  const pending = useMemo(
    () => ledger.filter((r) => r.status === "active").reduce((s, r) => s + r.amount, 0),
    [ledger],
  );
  const lifetimeEarned = useMemo(
    () => ledger.filter((r) => r.status === "earned" || r.status === "won").reduce((s, r) => s + r.amount, 0),
    [ledger],
  );
  const lifetimeLost = useMemo(
    () => ledger.filter((r) => r.status === "lost").reduce((s, r) => s + r.amount, 0),
    [ledger],
  );
  const settled = useMemo(
    () => ledger.filter((r) => r.status === "earned" || r.status === "won" || r.status === "lost"),
    [ledger],
  );
  const wins = settled.filter((r) => r.status === "earned" || r.status === "won").length;
  const winRate = settled.length === 0 ? 0 : Math.round((wins / settled.length) * 100);
  const balance = STARTING_BALANCE - pending + lifetimeEarned - lifetimeLost;

  const positionFor = useCallback(
    (storyId: string) => ledger.filter((r) => r.storyId === storyId && r.status === "active"),
    [ledger],
  );

  const stake = useCallback(
    (input: StakeInput) => {
      const row: WalletRow = {
        id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        text: input.beatText,
        amount: input.amount,
        status: "active",
        when: "now",
        storyId: input.storyId,
        branchId: input.branchId,
      };
      setLedger((prev) => [row, ...prev]);
      return row.id;
    },
    [setLedger],
  );

  const unstake = useCallback(
    (id: string) => {
      setLedger((prev) => prev.filter((r) => r.id !== id));
    },
    [setLedger],
  );

  const settleRound = useCallback(
    (storyId: string, winnerBranchId: string) => {
      setLedger((prev) =>
        prev.map((r) => {
          if (r.storyId !== storyId || r.status !== "active") return r;
          return {
            ...r,
            status: r.branchId === winnerBranchId ? "earned" : "lost",
            when: "just now",
            amount: r.branchId === winnerBranchId ? r.amount * 2 : r.amount,
          };
        }),
      );
    },
    [setLedger],
  );

  return {
    ledger,
    balance,
    pending,
    lifetimeEarned,
    winRate,
    positionFor,
    stake,
    unstake,
    settleRound,
  };
}
