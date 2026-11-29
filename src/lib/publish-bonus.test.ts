import assert from "node:assert/strict";
import { it } from "node:test";
import { confirmedPublishBonus } from "./publish-bonus.ts";

it("shows the confirmed first-publish reward of 25 stars", () => {
  assert.equal(confirmedPublishBonus({ granted: true, amount: 25 }), 25);
});
it("does not promise 25 stars on repeat publishing", () => {
  assert.equal(confirmedPublishBonus({ granted: false, amount: 0 }), null);
});
it("does not promise a reward while pending or after a failed grant", () => {
  assert.equal(confirmedPublishBonus(null), null);
  assert.equal(confirmedPublishBonus({ granted: false, amount: 25 }), null);
});