import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { safeReturnOrigin } from "./security-guards";

const emailOf = (claims: unknown) => {
  const e = (claims as { email?: unknown } | undefined)?.email;
  return typeof e === "string" && e ? e : undefined;
};
const originOf = () => safeReturnOrigin(getRequestHeader("origin"));

export const createCheckoutFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ item: z.enum(["stars_100", "stars_300", "stars_750", "stars_2000", "pro_monthly"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const { stripeClient, customerFor } = await import("./billing.server");
    const { PRO_PLAN, findStarPackage } = await import("./store-catalog");
    const stripe = stripeClient();
    const customer = await customerFor(stripe, context.userId, emailOf(context.claims), true);
    const origin = originOf();
    const isPro = data.item === "pro_monthly";
    const pkg = isPro ? null : findStarPackage(data.item);
    const price = isPro ? PRO_PLAN.stripePriceId : pkg?.stripePriceId;
    if (!price) throw new Error("Unknown item");
    const session = await stripe.checkout.sessions.create({
      mode: isPro ? "subscription" : "payment",
      ...(customer ? { customer } : {}),
      client_reference_id: context.userId,
      metadata: { user_id: context.userId, package_id: data.item },
      line_items: [{ price, quantity: 1 }],
      success_url: `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/?checkout=cancel`,
    });
    if (!session.url) throw new Error("Checkout unavailable");
    return { url: session.url };
  });

export const confirmCheckoutFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ sessionId: z.string().startsWith("cs_").max(200) }).parse(d))
  .handler(async ({ data, context }) => {
    const { stripeClient, confirmStarSession, syncProEntitlement } = await import("./billing.server");
    const stripe = stripeClient();
    const r = await confirmStarSession(stripe, context.userId, data.sessionId);
    if (r.kind === "pro") {
      const pro = await syncProEntitlement(stripe, context.userId, emailOf(context.claims));
      return { kind: "pro" as const, stars: 0, isPro: pro.isPro };
    }
    return { kind: "stars" as const, stars: r.stars, isPro: false };
  });

export const syncProFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { stripeClient, syncProEntitlement } = await import("./billing.server");
    return syncProEntitlement(stripeClient(), context.userId, emailOf(context.claims));
  });

export const openBillingPortalFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { stripeClient, customerFor } = await import("./billing.server");
    const stripe = stripeClient();
    const customer = await customerFor(stripe, context.userId, emailOf(context.claims), false);
    if (!customer) throw new Error("No subscription found");
    const s = await stripe.billingPortal.sessions.create({ customer, return_url: `${originOf()}/` });
    return { url: s.url };
  });
