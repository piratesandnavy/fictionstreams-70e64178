import { useCallback, useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useFsUi } from "@/components/fs/FsUiContext";
import { supabase } from "@/integrations/supabase/client";
import { getWalletFn, placeStakeFn, cancelStakeFn } from "./wallet.functions";
import { toast } from "sonner";
import type { LedgerRow, WalletState } from "./wallet.server";

export type WalletRow = LedgerRow;

export type StakeInput = {
  storyId: string;
  branchId: string;
  beatText: string;
  amount: number;
};

const EMPTY: WalletState = {
  balance: 0,
  pending: 0,
  lifetimeEarned: 0,
  lifetimeLost: 0,
  winRate: 0,
  ledger: [],
};

export function useWallet() {
  const { user } = useFsUi();
  const qc = useQueryClient();
  const getWallet = useServerFn(getWalletFn);
  const placeStake = useServerFn(placeStakeFn);
  const cancelStake = useServerFn(cancelStakeFn);

  const { data, isLoading } = useQuery({
    queryKey: ["wallet", user?.id ?? "anon"],
    queryFn: () => getWallet(),
    enabled: !!user,
    staleTime: 10_000,
  });

  const state = data ?? EMPTY;

  // Realtime: when any of my stakes flips status (e.g. cron settlement),
  // refetch wallet + ledger so balances update without a refresh.
  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel(`wallet:${user.id}:${Math.random().toString(36).slice(2, 8)}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "stakes", filter: `user_id=eq.${user.id}` },
        () => {
          qc.invalidateQueries({ queryKey: ["wallet"] });
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user?.id, qc]);

  const placeMut = useMutation({
    mutationFn: (input: StakeInput) =>
      placeStake({ data: { storyId: input.storyId, branchId: input.branchId, amount: input.amount } }),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: ["wallet"] });
      qc.invalidateQueries({ queryKey: ["proposalTallies", vars.storyId] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const cancelMut = useMutation({
    mutationFn: (stakeId: string) => cancelStake({ data: { stakeId } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["wallet"] });
      qc.invalidateQueries({ queryKey: ["proposalTallies"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const stake = useCallback(
    (input: StakeInput) => {
      // Optimistic: return a placeholder id; real id arrives async.
      const tempId = `temp-${Date.now()}`;
      placeMut.mutate(input, {
        onSuccess: (res) => {
          // Stash mapping so unstake by tempId can resolve to real id.
          tempMap.set(tempId, res.id);
        },
      });
      return tempId;
    },
    [placeMut],
  );

  const unstake = useCallback(
    (id: string) => {
      const realId = tempMap.get(id) ?? id;
      cancelMut.mutate(realId);
    },
    [cancelMut],
  );

  const positionFor = useCallback(
    (storyId: string) => state.ledger.filter((r) => r.storyId === storyId && r.status === "active"),
    [state.ledger],
  );

  const settleRound = useCallback(
    (_storyId: string, _winnerBranchId: string) => {
      // Settlement is server-side; client just refetches.
      qc.invalidateQueries({ queryKey: ["wallet"] });
    },
    [qc],
  );

  return useMemo(
    () => ({
      ledger: state.ledger,
      balance: state.balance,
      isLoading: !!user && isLoading,
      pending: state.pending,
      lifetimeEarned: state.lifetimeEarned,
      lifetimeLost: state.lifetimeLost,
      winRate: state.winRate,
      positionFor,
      stake,
      unstake,
      settleRound,
    }),
    [state, isLoading, user, positionFor, stake, unstake, settleRound],
  );
}

// Module-scoped temp-id → real-id map for the brief undo window.
const tempMap = new Map<string, string>();
