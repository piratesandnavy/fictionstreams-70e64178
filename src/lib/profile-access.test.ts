import { test } from "node:test";
import assert from "node:assert/strict";
import { ownsProfile } from "./profile-access.ts";

test("wallet and reading shelf belong only to the signed-in profile owner", () => {
  assert.equal(ownsProfile("owner", "owner"), true);
  assert.equal(ownsProfile("visitor", "owner"), false);
  assert.equal(ownsProfile(null, "owner"), false);
});