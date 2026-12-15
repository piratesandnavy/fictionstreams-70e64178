import Stripe from "stripe";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { PRO_PLAN, findStarPackage } from "./store-catalog";

export function stripeClient() {
  const key = process.env["STRIPE_SECRET_KEY"];
  if (!key) throw new Error("Payments are not configured");
  return new Stripe(key, { httpClient: Stripe.createFetchHttpClient() });
}

/** Finds or creates the Stripe customer bound to this account (metadata.user_id). */
export async function customerFor(stripe: Stripe, userId: string, email: string | undefined, create: boolean) {
  if (email) {
    const list = await stripe.customers.list({ email, limit: 20 });
    const match = list.data.find((c) => c.metadata["user_id"] === userId);
    if (match) return match.id;
  }
  if (!create) return null;
  const c = await stripe.customers.create({ ...(email ? { email } : {}), metadata: { user_id: userId } });
  return c.id;
}

/** Credits a paid star checkout once; returns stars credited (0 if already credited or not paid). */
export async function confirmStarSession(stripe: Stripe, userId: string, sessionId: string) {
  const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["line_items"] });
  if (session.client_reference_id !== userId) throw new Error("This checkout belongs to another account");
  if (session.mode !== "payment") return { kind: "pro" as const, stars: 0 };
  if (session.payment_status !== "paid") return { kind: "stars" as const, stars: 0, pending: true };
  const pkg = findStarPackage(session.metadata?.["package_id"] ?? "");
  const priceId = session.line_items?.data[0]?.price?.id;
  if (!pkg || priceId !== pkg.stripePriceId) throw new Error("Unknown star package");
  const { data, error } = await supabaseAdmin.rpc("credit_star_purchase", {
    _user_id: userId, _session_id: session.id, _package_id: pkg.id, _stars: pkg.stars, _amount_cents: session.amount_total ?? 0,
  });
  if (error) throw new Error("Could not credit stars");
  return { kind: "stars" as const, stars: data ? pkg.stars : 0, alreadyCredited: !data };
}

/** Mirrors the account's active Stripe Pro subscription into pro_entitlements. */
export async function syncProEntitlement(stripe: Stripe, userId: string, email: string | undefined) {
  const customer = await customerFor(stripe, userId, email, false);
  let active: { id: string; until: number } | null = null;
  if (customer) {
    const subs = await stripe.subscriptions.list({ customer, status: "all", limit: 20 });
    for (const s of subs.data) {
      if (s.status !== "active" && s.status !== "trialing") continue;
      const item = s.items.data.find((i) => i.price.id === PRO_PLAN.stripePriceId);
      if (item && (!active || item.current_period_end > active.until)) active = { id: s.id, until: item.current_period_end };
    }
  }
  if (active) {
    const { error } = await supabaseAdmin.from("pro_entitlements").upsert(
      { user_id: userId, provider: "stripe", subscription_id: active.id, active_until: new Date(active.until * 1000).toISOString(), revoked_at: null },
      { onConflict: "user_id" },
    );
    if (error) throw new Error("Could not update Pro");
  } else {
    await supabaseAdmin.from("pro_entitlements").update({ revoked_at: new Date().toISOString() })
      .eq("user_id", userId).eq("provider", "stripe").is("revoked_at", null);
  }
  return { isPro: !!active, activeUntil: active ? new Date(active.until * 1000).toISOString() : null, hasCustomer: !!customer };
}
