import assert from "node:assert/strict";
import { describe, it as test } from "node:test";
import { clearPublishedDraft, CREATE_DRAFT_KEY } from "./create-draft";

describe("published draft cleanup", () => {
  test("removes the previous story before resetting its form", () => {
    const saved = new Map([[CREATE_DRAFT_KEY, JSON.stringify({ title: "Previous story", coverUrl: "previous-cover.jpg" })]]);
    let form = { title: "Previous story", coverUrl: "previous-cover.jpg" };
    clearPublishedDraft({ removeItem: (key) => { saved.delete(key); } }, () => {
      assert.equal(saved.has(CREATE_DRAFT_KEY), false);
      form = { title: "", coverUrl: "" };
    });
    assert.equal(saved.has(CREATE_DRAFT_KEY), false);
    assert.deepEqual(form, { title: "", coverUrl: "" });
  });

  test("still resets story content when device storage is unavailable", () => {
    let title = "Previous story";
    clearPublishedDraft({ removeItem: () => { throw new Error("Storage blocked"); } }, () => { title = ""; });
    assert.equal(title, "");
  });
});