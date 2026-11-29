import assert from "node:assert/strict";
import { it } from "node:test";
import { canonNotification } from "./canon-notification.ts";

it("notifies the winning writer even when they are not the owner or a voter", () => {
  const notification = canonNotification("story", { id: "winner", author_id: "writer-without-stake", text: "The winning beat." });
  assert.equal(notification.userId, "writer-without-stake");
  assert.equal(notification.kind, "branch_canon");
  assert.equal(notification.storyId, "story");
  assert.equal(notification.deeplink, "/s/story");
  assert.equal(notification.extra.branchId, "winner");
});