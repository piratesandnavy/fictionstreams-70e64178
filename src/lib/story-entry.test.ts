import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseStoryEntrySearch, readerEntryRedirect } from "./story-entry";

describe("reader-first story entry", () => {
  it("opens direct story links in reader mode without an extra back-history entry", () => {
    assert.deepEqual(readerEntryRedirect("the-neon-drift", {}, ""), {
      to: "/s/$storyId/read", params: { storyId: "the-neon-drift" }, search: {}, hash: "", replace: true,
    });
  });
  it("keeps the jacket available only by explicit secondary access", () => {
    assert.equal(readerEntryRedirect("the-neon-drift", parseStoryEntrySearch({ view: "jacket" }), ""), null);
    assert.notEqual(readerEntryRedirect("the-neon-drift", parseStoryEntrySearch({ view: "other" }), ""), null);
  });
  it("preserves drop deep links and voting anchors", () => {
    const target = readerEntryRedirect("the-neon-drift", parseStoryEntrySearch({ beat: "drop-2" }), "pending");
    assert.deepEqual(target?.search, { beat: "drop-2" });
    assert.equal(target?.hash, "pending");
  });
});