import assert from "node:assert/strict";
import { it } from "node:test";
import { cleanRallyHandle, rallyIntentMatches, rallyMessage, rallyPath, rallyRole, rallySnippet, rallyTimeLeft, rallyVotesNeeded, RALLY_INTENT_TTL_MS } from "./rally";

const now = Date.parse("2026-12-16T12:00:00Z");

it("the writer's invite says it is their twist, that voting is free, and how long is left", () => {
  const msg = rallyMessage({ role: "writer", storyTitle: "Steve Jobs", author: "@sina", text: "The glass didn't reflect his face.", timeLeft: "42m", votesNeeded: 1 });
  assert.equal(msg, 'I just wrote the next twist in "Steve Jobs":\n\n“The glass didn\'t reflect his face.”\n\nVote free to make it canon before time runs out (42m left):');
});
it("a backer's invite credits the author and says how many votes are still needed", () => {
  const msg = rallyMessage({ role: "backer", storyTitle: "Steve Jobs", author: "sina", text: "x", timeLeft: null, votesNeeded: 2 });
  assert.match(msg, /^I'm backing this twist in "Steve Jobs" by @sina:/);
  assert.match(msg, /Cast a free vote so it wins the round \(2 more needed for canon\):$/);
});
it("invites never promise a deadline or a vote gap that does not exist", () => {
  assert.doesNotMatch(rallyMessage({ role: "writer", storyTitle: "T", author: "@a", text: "x", timeLeft: null, votesNeeded: 3 }), /left/);
  assert.doesNotMatch(rallyMessage({ role: "backer", storyTitle: "T", author: "@a", text: "x", timeLeft: "1h", votesNeeded: 0 }), /needed/);
});
it("quotes at most 80 characters of the branch", () => {
  const s = rallySnippet("a".repeat(200));
  assert.equal(s, `${"a".repeat(80)}…`);
  assert.equal(rallySnippet("*short*  twist"), "short twist");
});
it("time left is null for idle or expired rounds", () => {
  assert.equal(rallyTimeLeft(null, now), null);
  assert.equal(rallyTimeLeft("2026-12-16T11:59:00Z", now), null);
  assert.equal(rallyTimeLeft("2026-12-16T12:42:30Z", now), "42m");
  assert.equal(rallyTimeLeft("2026-12-16T14:14:00Z", now), "2h 14m");
  assert.equal(rallyTimeLeft("2026-12-16T12:00:20Z", now), "under a minute");
});
it("three votes are needed for canon", () => {
  assert.equal(rallyVotesNeeded(0), 3);
  assert.equal(rallyVotesNeeded(2), 1);
  assert.equal(rallyVotesNeeded(5), 0);
});
it("links carry the branch and only a plain inviter handle", () => {
  assert.equal(rallyPath("steve-jobs", "b1", "@sina"), "/s/steve-jobs/read?rally=b1&from=sina");
  assert.equal(rallyPath("steve-jobs", "b1", "<script>"), "/s/steve-jobs/read?rally=b1");
  assert.equal(cleanRallyHandle("free stars at evil.com"), undefined);
});
it("the sharer is the writer only on their own branch", () => {
  assert.equal(rallyRole("@Sina", "sina"), "writer");
  assert.equal(rallyRole("@mo", "@sina"), "backer");
  assert.equal(rallyRole(null, "@sina"), "backer");
});
it("a saved vote finishes after sign-in only for the same branch and within 30 minutes", () => {
  const intent = { storyId: "s", branchId: "b", at: now };
  assert.equal(rallyIntentMatches(intent, "s", "b", now + 60_000), true);
  assert.equal(rallyIntentMatches(intent, "s", "other", now + 60_000), false);
  assert.equal(rallyIntentMatches(intent, "s", "b", now + RALLY_INTENT_TTL_MS + 1), false);
  assert.equal(rallyIntentMatches(null, "s", "b", now), false);
});
