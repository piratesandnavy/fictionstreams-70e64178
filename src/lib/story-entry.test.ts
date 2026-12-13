import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseStoryEntrySearch, readerEntryRedirect, readerScrollTarget } from "./story-entry";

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

describe("reader entry destination", () => {
  it("voting skips both the saved bookmark and drop link", () => {
    assert.deepEqual(readerScrollTarget("pending", "drop-1", "drop-2", ["drop-1", "drop-2", "drop-3"]), { kind: "pending" });
  });
  it("reading a linked drop overrides the saved bookmark", () => {
    assert.deepEqual(readerScrollTarget("", "drop-1", "drop-2", ["drop-1", "drop-2", "drop-3"]), { kind: "beat", id: "drop-1" });
  });
  it("ordinary reading resumes an existing bookmark", () => {
    assert.deepEqual(readerScrollTarget("", undefined, "drop-2", ["drop-1", "drop-2", "drop-3"]), { kind: "bookmark", id: "drop-2" });
  });
  it("missing or final-drop bookmarks start at the top", () => {
    assert.deepEqual(readerScrollTarget("", undefined, "missing", ["drop-1"]), { kind: "top" });
    assert.deepEqual(readerScrollTarget("", undefined, "drop-1", ["drop-1"]), { kind: "top" });
  });
});
