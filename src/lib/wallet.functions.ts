import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { fetchWalletState } from "./wallet.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const getWalletFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return fetchWalletState(context.supabase, context.userId);
  });

export const placeStakeFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) =>
    z
      .object({
        storyId: z.string().min(1).max(120),
        branchId: z.string().min(1).max(120),
        amount: z.number().int().positive().max(100000),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row, error } = await supabase
      .from("stakes")
      .insert({
        user_id: userId,
        story_id: data.storyId,
        branch_id: data.branchId,
        amount: data.amount,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const cancelStakeFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) =>
    z.object({ stakeId: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    // Use the service-role client because the user-facing UPDATE policy on
    // stakes was removed to prevent users from self-modifying amount/status/payout.
    // We still scope the update to the authenticated user's own pending stake.
    const { error } = await supabaseAdmin
      .from("stakes")
      .update({ status: "refunded", settled_at: new Date().toISOString() })
      .eq("id", data.stakeId)
      .eq("user_id", userId)
      .eq("status", "pending");
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const spendCoverRedesignFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: balance, error } = await context.supabase.rpc("spend_cover_redesign");
    if (error) throw new Error(error.message);
    return { balance: Number(balance) };
  });

export const FIRST_PUBLISH_REWARD = 25;

export const grantFirstPublishBonusFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    // The reward is only for accounts that have actually published a story.
    const { data: published, error: publishedErr } = await supabaseAdmin
      .from("stories").select("id").eq("author_id", userId).limit(1);
    if (publishedErr) throw new Error("Could not check your stories");
    if (!published?.length) return { granted: false, amount: 0 };
    // Idempotent insert: unique (user_id, reason) constraint prevents duplicates.
    const { error: insertErr } = await supabaseAdmin
      .from("wallet_rewards")
      .insert({ user_id: userId, reason: "first_publish", amount: FIRST_PUBLISH_REWARD });
    if (insertErr) {
      // 23505 = unique violation → already granted; treat as no-op.
      const code = (insertErr as { code?: string }).code;
      if (code !== "23505") throw new Error(insertErr.message);
      return { granted: false, amount: 0 };
    }
    // Ensure a wallet row exists, then bump available balance.
    await supabaseAdmin
      .from("wallet_balances")
      .upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true });
    const { data: w } = await supabaseAdmin
      .from("wallet_balances")
      .select("available")
      .eq("user_id", userId)
      .maybeSingle();
    const current = Number(w?.available ?? 0);
    const { error: updErr } = await supabaseAdmin
      .from("wallet_balances")
      .update({ available: current + FIRST_PUBLISH_REWARD, updated_at: new Date().toISOString() })
      .eq("user_id", userId);
    if (updErr) throw new Error(updErr.message);
    return { granted: true, amount: FIRST_PUBLISH_REWARD };
  });
