import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { adAllowance, hasActivePro, REWARDED_ADS_ENABLED } from "./ad-visual-economy";

export async function loadVisualAccess(userId: string | null, visualIds: string[] = []) {
  const now = Date.now();
  if (!userId) return { isPro: false, passes: new Set<string>(), adAccess: null, proUntil: null as number | null };
  const [passes, pro, history] = await Promise.all([
    visualIds.length ? supabaseAdmin.from("visual_ad_passes").select("visual_id").eq("user_id", userId).in("visual_id", visualIds) : Promise.resolve({ data: [], error: null }),
    supabaseAdmin.from("pro_entitlements").select("active_until,revoked_at").eq("user_id", userId).maybeSingle(),
    supabaseAdmin.from("visual_ad_passes").select("granted_at").eq("user_id", userId).gt("granted_at", new Date(now - 24 * 60 * 60 * 1000).toISOString()).order("granted_at", { ascending: false }).limit(4),
  ]);
  if (passes.error || pro.error || history.error) throw new Error("Couldn't check visual access. Please try again.");
  const proUntil = pro.data ? Date.parse(pro.data.active_until) : null;
  const isPro = hasActivePro(proUntil, !!pro.data?.revoked_at, now);
  return {
    isPro, proUntil,
    passes: new Set((passes.data ?? []).map((p) => p.visual_id)),
    adAccess: { ...adAllowance((history.data ?? []).map((p) => Date.parse(p.granted_at)), now), available: REWARDED_ADS_ENABLED },
  };
}

// Only a future, provider-specific verified callback may call the grant RPC.
// There is deliberately no browser-callable completion endpoint.