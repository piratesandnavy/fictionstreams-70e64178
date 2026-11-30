import { canonNotification } from "./canon-notification";

export async function settleVoteRound(storyId: string, early = false) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("settle_story_vote_round", { p_story_id: storyId, p_early: early });
  if (error) throw new Error(error.message);
  const result = data as { settled: boolean; winnerBranchId?: string; roundKey?: string; waitingForVotes?: boolean; tied?: boolean } | null;
  if (!result?.settled || !result.winnerBranchId) return { storyId, settled: false, waitingForVotes: result?.waitingForVotes ?? false };
  const [winnerRes, storyRes, betsRes] = await Promise.all([
    supabaseAdmin.from("branches").select("id,text,author_id").eq("id", result.winnerBranchId).single(),
    supabaseAdmin.from("stories").select("author_id").eq("id", storyId).single(),
    supabaseAdmin.from("stakes").select("user_id,status,payout").eq("story_id", storyId).eq("round_key", result.roundKey ?? ""),
  ]);
  const { emitNotification } = await import("./notifications.server");
  const winner = winnerRes.data;
  if (winner) await emitNotification(canonNotification(storyId, winner));
  const byUser = new Map<string, { won: boolean; payout: number }>();
  for (const bet of betsRes.data ?? []) {
    if (bet.status !== "won" && bet.status !== "lost") continue;
    const entry = byUser.get(bet.user_id) ?? { won: false, payout: 0 };
    entry.won ||= bet.status === "won";
    entry.payout += Number(bet.payout ?? 0);
    byUser.set(bet.user_id, entry);
  }
  await Promise.all([...byUser].map(([userId, bet]) => emitNotification({
    userId, kind: bet.won ? "stake_won" : "stake_lost",
    title: bet.won ? "your bet won" : "round settled",
    body: bet.won ? `${bet.payout} ★ returned from the betting pool.` : "The readers elected another branch.",
    storyId, deeplink: `/s/${storyId}`,
  })));
  if (storyRes.data) await emitNotification({ userId: storyRes.data.author_id, kind: "round_settled", title: "round settled", body: winner?.text.slice(0, 120) ?? "The readers elected the next drop.", storyId, deeplink: `/s/${storyId}` });
  return { storyId, settled: true, winnerBranchId: result.winnerBranchId };
}