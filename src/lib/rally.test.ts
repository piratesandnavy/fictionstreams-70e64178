import assert from "node:assert/strict";
import { it } from "node:test";
import { cleanRallyHandle, rallyIntentMatches, rallyMessage, rallyPath, rallyRole, rallySnippet, rallyTimeLeft, rallyVotesNeeded, RALLY_INTENT_TTL_MS } from "./rally";

const now = Date.parse("2026-12-16T12:00:00Z");

it("the writer's invite asks a personal favor without product jargon", () => {
  const msg = rallyMessage({ role: "writer", text: "The glass didn't reflect his face." });
  assert.equal(msg, "Can you do me a quick favor and vote for my line in this story?\n\n“The glass didn't reflect his face.”\n\nTap here to vote (free, takes 2 seconds):");
});
it("a backer's invite asks for a vote without naming the author", () => {
  const msg = rallyMessage({ role: "backer", text: "The glass didn't reflect his face." });
  assert.equal(msg, "Can you do me a quick favor and vote for this line in a story I’m reading?\n\n“The glass didn't reflect his face.”\n\nTap here to vote (free, takes 2 seconds):");
  assert.doesNotMatch(msg, /twist|canon|round|@sina/i);
});
it("dialogue is not wrapped in a second pair of quotation marks", () => {
  const msg = rallyMessage({ role: "writer", text: '“Not aliens,” he said, too quickly.' });
  assert.match(msg, /\n\n“Not aliens,” he said, too quickly\.\n\n/);
  assert.doesNotMatch(msg, /““/);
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
it("new links are short and carry only the branch", () => {
  assert.equal(rallyPath("steve-jobs", "b1"), "/v/steve-jobs?b=b1");
  assert.equal(rallyPath("low orbit", "branch/1"), "/v/low%20orbit?b=branch%2F1");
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
