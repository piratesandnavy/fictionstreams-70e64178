import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseStoryEntrySearch, readerEntryRedirect } from "./story-entry";

describe("story-first entry", () => {
  it("opens story links on the Story View", () => {
    assert.equal(readerEntryRedirect("the-neon-drift", {}, ""), null);
    assert.equal(readerEntryRedirect("the-neon-drift", parseStoryEntrySearch({ view: "jacket" }), ""), null);
  });
  it("sends drop deep links into Reader Mode, keeping the anchor", () => {
    const target = readerEntryRedirect("the-neon-drift", parseStoryEntrySearch({ beat: "drop-2" }), "pending");
    assert.deepEqual(target?.search, { beat: "drop-2" });
    assert.equal(target?.hash, "pending");
  });
});
