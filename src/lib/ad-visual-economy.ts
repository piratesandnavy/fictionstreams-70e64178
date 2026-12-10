export const AD_REWARD_LIMIT = 4;
export const AD_REWARD_WINDOW_MS = 24 * 60 * 60 * 1000;
// No ad SDK or verified completion adapter is connected yet. Never simulate rewards.
export const REWARDED_ADS_ENABLED = false;

export function adAllowance(completions: readonly number[], now: number) {
  const recent = completions.filter((t) => Number.isFinite(t) && t <= now && t > now - AD_REWARD_WINDOW_MS).sort((a, b) => a - b);
  const remaining = Math.max(0, AD_REWARD_LIMIT - recent.length);
  const blocking = recent[recent.length - AD_REWARD_LIMIT];
  return { remaining, readyAt: remaining === 0 && blocking !== undefined ? blocking + AD_REWARD_WINDOW_MS : null };
}

export function visualUnlockState(input: {
  signedIn: boolean; producer: boolean; permanentUnlock: boolean; isPro: boolean;
  completions: readonly number[]; now: number; adsEnabled: boolean;
}) {
  if (!input.signedIn) return "NEED_STARS" as const;
  if (input.producer || input.permanentUnlock || input.isPro) return "CAN_VIEW" as const;
  if (adAllowance(input.completions, input.now).remaining === 0) return "IN_COOLDOWN" as const;
  return input.adsEnabled ? "CAN_WATCH_AD" as const : "ADS_UNAVAILABLE" as const;
}

export function hasActivePro(activeUntil: number | null, revoked: boolean, now: number) {
  return !revoked && activeUntil !== null && activeUntil > now;
}