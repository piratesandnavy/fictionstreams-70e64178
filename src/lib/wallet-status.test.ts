import assert from "node:assert/strict";
import { it } from "node:test";
import { walletStatusFor } from "./wallet-status.ts";

it("shows only pending stakes as an open position", () => {
  assert.equal(walletStatusFor("pending"), "active");
  assert.equal(walletStatusFor("won"), "earned");
  assert.equal(walletStatusFor("lost"), "lost");
});

it("never presents a refunded or unknown stake as staked", () => {
  assert.equal(walletStatusFor("refunded"), "refunded");
  assert.notEqual(walletStatusFor("refunded"), "active");
  assert.notEqual(walletStatusFor("whatever"), "active");
});
