import assert from "node:assert/strict";
import { it } from "node:test";
import { normalizeCast, titleCaseWords, castLine, CAST_MAX } from "./cast.ts";

it("capitalizes the first letter of each word", () => {
  assert.equal(titleCaseWords("friends turn foes"), "Friends Turn Foes");
});
it("keeps capitals the writer typed", () => {
  assert.equal(titleCaseWords("the NYPD and mcKay"), "The NYPD And McKay");
});
it("dedupes cast names case-insensitively and drops empties", () => {
  assert.deepEqual(normalizeCast([{ name: "Jack", anchor: "partner" }, { name: "jack", anchor: "x" }, { name: " ", anchor: "y" }]),
    [{ name: "Jack", anchor: "partner" }]);
});
it("caps the cast size", () => {
  assert.equal(normalizeCast(Array.from({ length: 10 }, (_, i) => ({ name: `N${i}`, anchor: "" }))).length, CAST_MAX);
});
it("rejects non-array cast", () => {
  assert.deepEqual(normalizeCast("Jack"), []);
});
it("joins cast names with anchors", () => {
  assert.equal(castLine([{ name: "Jill", anchor: "broker" }, { name: "Jack", anchor: "" }]), "Jill (broker); Jack");
});
it("keeps letters after an inner apostrophe lowercase", () => {
  assert.equal(titleCaseWords("the shepherd's son"), "The Shepherd's Son");
  assert.equal(titleCaseWords("don’t look back"), "Don’t Look Back");
});
