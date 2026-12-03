import assert from "node:assert/strict";
import { it } from "node:test";
import { friendlyAiError } from "./ai-errors.ts";

it("maps out-of-credit gateway errors to the resting state without raw json", () => {
  const r = friendlyAiError(new Error('{"status":402,"type":"payment_required","title":"not enough credits"}'));
  assert.equal(r.kind, "resting");
  assert.ok(!r.message.includes("{"));
});

it("maps rate limits to busy", () => {
  assert.equal(friendlyAiError(new Error("Image generation failed (429)")).kind, "busy");
});
