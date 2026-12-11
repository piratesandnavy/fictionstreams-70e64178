import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loungePostInput, loungeReactionInput } from "./lounge";
const base = {
  storyId: "romeo-juliette",
  branchId: "drop-3",
  text: "I think she knows.",
  emotion: null,
};
describe("The Lounge", () => {
  it("keeps individual drop context in a story-wide conversation", () =>
    assert.equal(loungePostInput.parse(base).branchId, "drop-3"));
  it("allows general story discussion without a drop", () =>
    assert.equal(loungePostInput.parse({ ...base, branchId: null }).branchId, null));
  it("supports gasp, chills, fire, twist and dark emotions", () => {
    for (const kind of ["gasp", "chills", "fire", "twist", "dark"])
      assert.equal(
        loungeReactionInput.parse({
          storyId: base.storyId,
          branchId: base.branchId,
          kind,
          remove: false,
        }).kind,
        kind,
      );
    assert.equal(
      loungeReactionInput.safeParse({
        storyId: base.storyId,
        branchId: base.branchId,
        kind: "unknown",
        remove: false,
      }).success,
      false,
    );
  });
  it("rejects blank messages", () =>
    assert.equal(loungePostInput.safeParse({ ...base, text: "  " }).success, false));
  it("keeps message emotions attached to their drop", () =>
    assert.deepEqual(loungePostInput.parse({ ...base, emotion: "gasp" }), {
      ...base,
      emotion: "gasp",
    }));
});
