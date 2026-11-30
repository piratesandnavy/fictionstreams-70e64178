import assert from "node:assert/strict";
import { it } from "node:test";
import { STORY_CADENCES, DEFAULT_CADENCE } from "./story-cadence";

it("express drama supports 15m, 30m, 1h and 2h", () => {
  assert.deepEqual(STORY_CADENCES.filter((c) => c.express).map((c) => c.hours), [0.25, 0.5, 1, 2]);
});
it("keeps daily pacing as the default", () => assert.equal(DEFAULT_CADENCE.hours, 24));