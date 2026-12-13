// Approved store catalog. Ids map to future Stripe / App Store / Play consumables.
export type StarPackage = { id: "stars_100" | "stars_300" | "stars_750" | "stars_2000"; name: string; stars: number; priceCents: number; badge?: string };

export const STAR_PACKAGES: StarPackage[] = [
  { id: "stars_100", name: "Pouch", stars: 100, priceCents: 199 },
  { id: "stars_300", name: "Chest", stars: 300, priceCents: 499, badge: "+20% bonus" },
  { id: "stars_750", name: "Vault", stars: 750, priceCents: 999, badge: "Most popular" },
  { id: "stars_2000", name: "Patron Treasury", stars: 2000, priceCents: 2499, badge: "Best value" },
];

export const PRO_PLAN = {
  id: "pro_monthly",
  name: "FictionStreams Pro",
  priceCents: 499,
  interval: "month",
  perks: ["Watch existing panels and videos — no stars or ads", "No ad or generation cooldowns", "Six exclusive art styles for covers and productions", "Regenerate story covers", "Pro badge on your handle"],
} as const;

/** Checkout is off until a payment provider is connected. */
export const CHECKOUT_ENABLED = false;

export const formatPrice = (cents: number) => `$${(cents / 100).toFixed(2)}`;
