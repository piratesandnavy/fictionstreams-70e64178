import assert from "node:assert/strict";
import { it } from "node:test";
import {
  shouldLandOnWalkthrough,
  takeWalkthroughTurn,
  WALKTHROUGH_HEAD_SCRIPT,
  WALKTHROUGH_SEEN_KEY,
} from "./walkthrough";

const HUMAN = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1";
const BOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";

function store(initial: string[]) {
  const keys = [...initial];
  return {
    keys,
    get length() { return keys.length; },
    key: (i: number) => keys[i] ?? null,
    setItem: (k: string) => { if (!keys.includes(k)) keys.push(k); },
  };
}

function runHeadScript(initial: string[], userAgent: string) {
  const s = store(initial);
  let target: string | undefined;
  new Function("localStorage", "navigator", "location", WALKTHROUGH_HEAD_SCRIPT)(
    s, { userAgent }, { replace: (to: string) => { target = to; } },
  );
  return { landed: target === "/how-it-works", keys: s.keys };
}

it("a brand-new visitor lands on the walkthrough exactly once", () => {
  const s = store([]);
  assert.equal(takeWalkthroughTurn(s, HUMAN), true);
  assert.equal(takeWalkthroughTurn(s, HUMAN), false);
});

it("returning readers and signed-in people are never interrupted", () => {
  assert.equal(shouldLandOnWalkthrough([WALKTHROUGH_SEEN_KEY], HUMAN), false);
  assert.equal(shouldLandOnWalkthrough(["fs_bookmark_rostam"], HUMAN), false);
  assert.equal(shouldLandOnWalkthrough(["sb-abc-auth-token"], HUMAN), false);
});

it("search and link-preview crawlers always get the homepage", () => {
  const s = store([]);
  assert.equal(takeWalkthroughTurn(s, BOT), false);
  assert.deepEqual(s.keys, []);
});

it("the inline homepage script decides exactly like the shared rule", () => {
  const cases: [string[], string][] = [
    [[], HUMAN], [[], BOT], [[WALKTHROUGH_SEEN_KEY], HUMAN], [["fs_reader_prefs"], HUMAN], [["sb-x-auth-token"], HUMAN], [["theme"], HUMAN],
  ];
  for (const [keys, ua] of cases) {
    const s = store(keys);
    const expected = takeWalkthroughTurn(s, ua);
    const actual = runHeadScript(keys, ua);
    assert.equal(actual.landed, expected, `${keys.join(",")} / ${ua}`);
    assert.deepEqual(actual.keys, s.keys);
  }
});
