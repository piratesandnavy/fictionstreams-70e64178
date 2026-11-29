import assert from "node:assert/strict";
import { it } from "node:test";
import { appendCliffhanger, validateCliffhangers, PROPOSAL_STAKE } from "./cliffhangers.ts";

it("proposals have no automatic stake after removing the stake section", () => {
  assert.equal(PROPOSAL_STAKE, 0);
});

it("returns exactly three distinct draft-based cliffhangers", () => {
  const endings = ["Then she heard her own voice.", "The lock began to turn.", "Who had left the fourth cup?"];
  assert.deepEqual(validateCliffhangers(endings, "She waited."), endings);
  assert.throws(() => validateCliffhangers(endings.slice(0, 2), "She waited."));
  assert.throws(() => validateCliffhangers([endings[0], endings[0], endings[0]], "She waited."));
});

it("appends an ending without replacing the input and enforces the 280-character limit", () => {
  assert.equal(appendCliffhanger("She waited.", "The door opened."), "She waited. The door opened.");
  assert.equal(appendCliffhanger("x".repeat(278), "y"), `${"x".repeat(278)} y`);
  assert.equal(appendCliffhanger("x".repeat(279), "y"), null);
  assert.throws(() => validateCliffhangers(["one", "two", "three"], "x".repeat(278)));
});