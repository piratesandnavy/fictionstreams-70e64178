import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { it } from "node:test";

// Run only against an isolated fixture with an expired clock and an existing vote.
const storyId = process.env['STORY_VOTE_TEST_ID'];
const enabled = !!storyId;

it("expired votes wake the cadence, retain one row and do not extend a running clock", { skip: !enabled }, async () => {
  if (!storyId) return;
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  assert.ok(url && key);
  const session = JSON.parse(readFileSync('/root/.cache/lovable-auth/session.json', 'utf8')) as { session: { access_token: string } };
  const request = async (path: string, body?: unknown) => {
    const response = await fetch(`${url}/rest/v1/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { apikey: key, Authorization: `Bearer ${session.session.access_token}`, 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return { ok: response.ok, value: await response.json() };
  };
  const before = await request(`stories?id=eq.${storyId}&select=closes_at,cadence_hours`);
  assert.ok(before.ok);
  assert.ok(Date.parse(before.value[0].closes_at) <= Date.now());
  const branch = process.env['STORY_VOTE_TEST_BRANCH'];
  const closedBranch = process.env['STORY_VOTE_TEST_CLOSED_BRANCH'];
  assert.ok(branch && closedBranch);
  assert.ok((await request('rpc/cast_story_vote', { p_story_id: storyId, p_branch_id: branch })).ok);
  const after = await request(`stories?id=eq.${storyId}&select=closes_at`);
  const remaining = Date.parse(after.value[0].closes_at) - Date.now();
  assert.ok(remaining > 14 * 60_000 && remaining <= 15 * 60_000);
  const votes = await request(`story_votes?story_id=eq.${storyId}&select=branch_id`);
  assert.equal(votes.value.length, 1);
  assert.equal(votes.value[0].branch_id, branch);
  assert.ok((await request('rpc/cast_story_vote', { p_story_id: storyId, p_branch_id: branch })).ok);
  const repeat = await request(`stories?id=eq.${storyId}&select=closes_at`);
  assert.equal(repeat.value[0].closes_at, after.value[0].closes_at);
  const removed = await request('rpc/withdraw_story_vote', { p_story_id: storyId, p_branch_id: branch });
  assert.ok(removed.ok);
  assert.equal(removed.value, null);
  const empty = await request(`story_votes?story_id=eq.${storyId}&select=branch_id`);
  assert.equal(empty.value.length, 0);
  const withdrawnClock = await request(`stories?id=eq.${storyId}&select=closes_at`);
  assert.equal(withdrawnClock.value[0].closes_at, after.value[0].closes_at);
  const repeatedRemoval = await request('rpc/withdraw_story_vote', { p_story_id: storyId, p_branch_id: branch });
  assert.ok(repeatedRemoval.ok);
  assert.equal(repeatedRemoval.value, null);
  assert.ok((await request('rpc/cast_story_vote', { p_story_id: storyId, p_branch_id: branch })).ok);
  const otherBranch = process.env['STORY_VOTE_TEST_OTHER_BRANCH'];
  assert.ok(otherBranch);
  assert.ok((await request('rpc/cast_story_vote', { p_story_id: storyId, p_branch_id: otherBranch })).ok);
  const staleRemoval = await request('rpc/withdraw_story_vote', { p_story_id: storyId, p_branch_id: branch });
  assert.ok(staleRemoval.ok);
  assert.equal(staleRemoval.value, otherBranch);
  assert.equal((await request(`story_votes?story_id=eq.${storyId}&select=branch_id`)).value.length, 1);
  assert.ok((await request('rpc/withdraw_story_vote', { p_story_id: storyId, p_branch_id: otherBranch })).ok);
  const closedRemoval = await request('rpc/withdraw_story_vote', { p_story_id: storyId, p_branch_id: closedBranch });
  assert.equal(closedRemoval.ok, false);
  assert.equal(closedRemoval.value.message, 'Branch is no longer open');
  const rejected = await request('rpc/cast_story_vote', { p_story_id: storyId, p_branch_id: closedBranch });
  assert.equal(rejected.ok, false);
  assert.equal(rejected.value.message, 'Branch is no longer open');
});