import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MODERATION_MESSAGE, MODERATION_UNAVAILABLE, moderationDecision, reportInput } from "./moderation.ts";

describe("moderationDecision", () => {
  it("lets clean text through", () => {
    assert.deepEqual(moderationDecision({ allowed: true, category: "none" }, "story"), { ok: true });
  });
  it("refuses explicit text on every surface", () => {
    for (const surface of ["story", "visual", "discussion"] as const) {
      assert.deepEqual(moderationDecision({ allowed: false, category: "sexual_explicit" }, surface), { ok: false, message: MODERATION_MESSAGE });
    }
  });
  it("refuses when a blocked category is named even if marked allowed", () => {
    assert.equal(moderationDecision({ allowed: true, category: "sexual_minors" }, "story").ok, false);
  });
  it("does not block writing when the checker is down", () => {
    assert.deepEqual(moderationDecision(null, "story"), { ok: true });
    assert.deepEqual(moderationDecision(null, "discussion"), { ok: true });
  });
  it("holds image and video directions when the checker is down", () => {
    assert.deepEqual(moderationDecision(null, "visual"), { ok: false, message: MODERATION_UNAVAILABLE });
  });
});

describe("reportInput", () => {
  it("accepts a drop id and requires a real id for visuals and messages", () => {
    assert.equal(reportInput.safeParse({ targetType: "branch", targetId: "u-123-ab", reason: "sexual" }).success, true);
    assert.equal(reportInput.safeParse({ targetType: "visual", targetId: "u-123-ab", reason: "sexual" }).success, false);
    assert.equal(reportInput.safeParse({ targetType: "visual", targetId: "3f2b0c9e-6a54-4a0e-9d0b-3a7d2a2f3c11", reason: "hate" }).success, true);
  });
});
