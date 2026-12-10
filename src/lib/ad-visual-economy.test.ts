import assert from "node:assert/strict";
import { it } from "node:test";
import { adAllowance, hasActivePro, visualUnlockState, AD_REWARD_WINDOW_MS, REWARDED_ADS_ENABLED } from "./ad-visual-economy.ts";
const H = 60 * 60 * 1000;
const base = { signedIn: true, producer: false, permanentUnlock: false, isPro: false, completions: [], now: 30 * H, adsEnabled: true };
it("four rewards exhaust the account allowance", () => {
  assert.equal(adAllowance([26 * H, 27 * H, 28 * H], 30 * H).remaining, 1);
  assert.deepEqual(adAllowance([26 * H, 27 * H, 28 * H, 29 * H], 30 * H), { remaining: 0, readyAt: 50 * H });
});
it("a slot reopens exactly 24 hours after its reward, not after four hours", () => {
  assert.equal(AD_REWARD_WINDOW_MS, 24 * H);
  assert.equal(adAllowance([26 * H, 27 * H, 28 * H, 29 * H], 34 * H).remaining, 0);
  assert.equal(adAllowance([26 * H, 27 * H, 28 * H, 29 * H], 50 * H).remaining, 1);
});
it("a permanent pass remains playable during ad cooldown", () => {
  assert.equal(visualUnlockState({ ...base, permanentUnlock: true, completions: [26 * H, 27 * H, 28 * H, 29 * H] }), "CAN_VIEW");
});
it("Pro bypasses the viewing gate only while entitlement is active", () => {
  assert.equal(hasActivePro(31 * H, false, 30 * H), true);
  assert.equal(hasActivePro(30 * H, false, 30 * H), false);
  assert.equal(hasActivePro(31 * H, true, 30 * H), false);
  assert.equal(visualUnlockState({ ...base, isPro: true, completions: [26 * H, 27 * H, 28 * H, 29 * H] }), "CAN_VIEW");
});
it("a guest cannot use a claimed pass or Pro status", () => {
  assert.equal(visualUnlockState({ ...base, signedIn: false, permanentUnlock: true, isPro: true }), "NEED_STARS");
});
it("unconnected ads cannot offer a reward", () => {
  assert.equal(REWARDED_ADS_ENABLED, false);
  assert.equal(visualUnlockState({ ...base, adsEnabled: REWARDED_ADS_ENABLED }), "ADS_UNAVAILABLE");
  assert.equal(visualUnlockState(base), "CAN_WATCH_AD");
});