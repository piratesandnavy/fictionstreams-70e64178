import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assembleParticipants } from "./story-participants.ts";

const profiles = ["owner", "canon", "proposal", "voter", "other"].map((id) => ({
  id, handle: `@${id}`, hue: "bg-accent",
}));

describe("real story participants", () => {
  it("includes the story creator first even without branches or voters", () => {
    assert.deepEqual(assembleParticipants("owner", [], [], profiles), [{ handle: "@owner", hue: "bg-accent" }]);
  });
  it("includes canon authors and open proposal authors, not unrelated authors", () => {
    const result = assembleParticipants("owner", [
      { author_id: "canon", is_canon: true, is_proposal: false },
      { author_id: "proposal", is_canon: false, is_proposal: true },
      { author_id: "other", is_canon: false, is_proposal: false },
    ], [], profiles);
    assert.deepEqual(result.map((p) => p.handle), ["@owner", "@canon", "@proposal"]);
  });
  it("includes voters only once, even if they also authored a branch", () => {
    const result = assembleParticipants("owner", [
      { author_id: "canon", is_canon: true, is_proposal: false },
    ], ["voter", "voter", "canon", "owner"], profiles);
    assert.deepEqual(result.map((p) => p.handle), ["@owner", "@canon", "@voter"]);
  });
  it("omits missing and unclaimed profiles and returns only public profile fields", () => {
    assert.deepEqual(assembleParticipants("missing", [], ["unclaimed", "owner"], [
      ...profiles, { id: "unclaimed", handle: null, hue: "bg-accent" },
    ]), [{ handle: "@owner", hue: "bg-accent" }]);
  });
});