import assert from "node:assert/strict";
import { it } from "node:test";
import { STORY_CADENCES, DEFAULT_CADENCE } from "./story-cadence";

it("creation offers only flash, rapid and daily", () => {
  assert.deepEqual(STORY_CADENCES.map((c) => c.id), ["flash", "rapid", "daily"]);
});
it("flash counts votes every 15 minutes", () => {
  assert.equal(STORY_CADENCES.find((c) => c.id === "flash")?.hours, 0.25);
});
it("rapid counts votes every hour", () => {
  assert.equal(STORY_CADENCES.find((c) => c.id === "rapid")?.hours, 1);
});
it("daily counts votes every 24 hours", () => {
  assert.equal(STORY_CADENCES.find((c) => c.id === "daily")?.hours, 24);
});
it("keeps daily pacing as the default", () => assert.equal(DEFAULT_CADENCE.hours, 24));