import { it } from "node:test";
import assert from "node:assert/strict";
import { readingProgress } from "./profile-shelf";

it("counts the saved canon drop as the reader's current position", () => {
  assert.equal(
    JSON.stringify(readingProgress(["a", "b", "c"], "b")),
    JSON.stringify({ canonDrops: 3, readDrops: 2 }),
  );
});

it("does not invent progress without a canon bookmark", () => {
  assert.equal(
    JSON.stringify(readingProgress(["a", "b"], null)),
    JSON.stringify({ canonDrops: 2, readDrops: 0 }),
  );
  assert.equal(
    JSON.stringify(readingProgress(["a", "b"], "pending")),
    JSON.stringify({ canonDrops: 2, readDrops: 0 }),
  );
});
