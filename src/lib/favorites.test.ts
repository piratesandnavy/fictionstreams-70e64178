import assert from "node:assert/strict";
import { it } from "node:test";
import { canAffordFavorite, FAVORITE_COST } from "./favorites";
it("favoriting costs 100 stars", () => assert.equal(FAVORITE_COST, 100));
it("needs at least 100 stars", () => {
  assert.equal(canAffordFavorite(99), false);
  assert.equal(canAffordFavorite(100), true);
});
