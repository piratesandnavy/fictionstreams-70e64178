// Approved store catalog. Ids map to future Stripe / App Store / Play consumables.
export type StarPackage = { id: "stars_100" | "stars_300" | "stars_750" | "stars_2000"; name: string; stars: number; priceCents: number; stripePriceId: string; badge?: string };

export const STAR_PACKAGES: StarPackage[] = [
  { id: "stars_100", stripePriceId: "price_1UmqBpJ1lLcvh7oPSuLMne1r", name: "Pouch", stars: 100, priceCents: 199 },
  { id: "stars_300", stripePriceId: "price_1UmqBtJ1lLcvh7oPAqAlhhuC", name: "Chest", stars: 300, priceCents: 499, badge: "+20% bonus" },
  { id: "stars_750", stripePriceId: "price_1UmqBuJ1lLcvh7oPKguaXiEt", name: "Vault", stars: 750, priceCents: 999, badge: "Most popular" },
  { id: "stars_2000", stripePriceId: "price_1UmqBvJ1lLcvh7oPYc7pfKiD", name: "Patron Treasury", stars: 2000, priceCents: 2499, badge: "Best value" },
];

export const PRO_PLAN = {
  id: "pro_monthly",
  name: "FictionStreams Pro",
  priceCents: 499,
  interval: "month",
  stripePriceId: "price_1UmqBwJ1lLcvh7oPBxssNAY5",
  perks: ["Watch every existing panel, storyboard and video — no stars", "No production cooldowns in Producer Studio", "Six exclusive art styles for covers, characters and scenes", "Unlimited story cover redesigns", "Every portrait style variant for your characters", "Pro badge on your handle"],
} as const;

/** Stripe Checkout is live; stars are credited only server-side after Stripe confirms payment. */
export const CHECKOUT_ENABLED = true;

export const findStarPackage = (id: string) => STAR_PACKAGES.find((p) => p.id === id);

export const formatPrice = (cents: number) => `$${(cents / 100).toFixed(2)}`;
