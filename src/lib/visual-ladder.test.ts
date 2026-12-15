import assert from "node:assert/strict";
import { it } from "node:test";
import {
  COOLDOWN_WINDOW_MS,
  VISUAL_COST,
  buildStoryboardPrompts,
  buildVisualPrompt,
  cleanScene,
  cooldownState,
  orderCuts,
  productionCost,
  selectVisualCast,
  storyboardBeatLabels,
} from "./visual-ladder.ts";

const H = 60 * 60 * 1000;
it("selected characters reuse saved appearances and ignore unknown names", () => {
  assert.deepEqual(
    selectVisualCast(
      [
        { name: "Lena", anchor: "black bob, amber eyes" },
        { name: "Max", anchor: "silver hair" },
      ],
      ["Lena", "Intruder"],
    ),
    [{ name: "Lena", anchor: "black bob, amber eyes" }],
  );
});
it("empty selection excludes cast and omitted selection preserves existing prompts", () => {
  const cast = [{ name: "Lena", anchor: "black bob" }];
  assert.deepEqual(selectVisualCast(cast, []), []);
  assert.deepEqual(selectVisualCast(cast), cast);
});
it("prices: panel 50, video 250", () => assert.deepEqual(VISUAL_COST, { panel: 50, video: 250 }));
it("three unlocks in 4h then cooldown until oldest expires", () => {
  const now = 10 * H;
  assert.equal(cooldownState([now - H, now - 2 * H], now, false).remaining, 1);
  const s = cooldownState([now - H, now - 2 * H, now - 3 * H], now, false);
  assert.equal(s.locked, true);
  assert.equal(s.readyAt, now - 3 * H + COOLDOWN_WINDOW_MS);
  assert.equal(cooldownState([now - 5 * H, now - H, now - 2 * H], now, false).locked, false);
});
it("pro skips cooldown", () => assert.equal(cooldownState([1, 1, 1, 1], 2, true).locked, false));
it("prompt uses presets and drop text", () => {
  const p = buildVisualPrompt({
    kind: "panel",
    storyTitle: "nirvana",
    dropText: "she vanished",
    style: "watercolor",
    scene: "  rain on   the pier ",
  });
  assert.ok(
    p.includes("she vanished") && p.includes("watercolor") && p.includes("rain on the pier"),
  );
});
it("scene description is capped at 300 chars", () =>
  assert.equal(cleanScene("x".repeat(500)).length, 300));
it("founding cut stays first regardless of votes", () => {
  const c = orderCuts([
    { id: "a", is_founding: false, votes: 9, created_at: "2" },
    { id: "f", is_founding: true, votes: 0, created_at: "1" },
    { id: "b", is_founding: false, votes: 3, created_at: "3" },
  ]);
  assert.deepEqual(
    c.map((x) => x.id),
    ["f", "a", "b"],
  );
});
import { canViewVisual, mediaPath, unlockSplit } from "./visual-ladder.ts";
it("panels remain 2 stars with one star each to producer and platform", () => {
  assert.deepEqual(unlockSplit("panel"), { price: 2, producer: 1, author: 0, cast: 0, treasury: 1 });
});
it("videos pay 9 stars producer, 3 author and 8 platform from 20 stars", () => {
  assert.deepEqual(unlockSplit("video"), { price: 20, producer: 9, author: 3, cast: 0, treasury: 8 });
});
it("a video made with another producer's cast deck pays 7 producer, 2 deck owner, 3 author, 8 platform", () => {
  assert.deepEqual(unlockSplit("video", true), { price: 20, producer: 7, author: 3, cast: 2, treasury: 8 });
});
it("panels pay no cast royalty", () => {
  assert.deepEqual(unlockSplit("panel", true), { price: 2, producer: 1, author: 0, cast: 0, treasury: 1 });
});
it("only the producer or a reader who unlocked can view", () => {
  assert.equal(canViewVisual("p", "p", false), true);
  assert.equal(canViewVisual("p", "r", false), false);
  assert.equal(canViewVisual("p", "r", true), true);
  assert.equal(canViewVisual("p", null, true), false);
});
it("media path from public url", () =>
  assert.equal(
    mediaPath("https://x/storage/v1/object/public/drop-visuals/panels/a.png"),
    "panels/a.png",
  ));

it("scene direction preserves canon and selected locked character anchors", () => {
  const p = buildVisualPrompt({
    kind: "panel",
    storyTitle: "A Tale",
    dropText: "Lena opens the door.",
    style: "watercolor",
    scene: "Lena in bright rain",
    cast: [{ name: "Lena", anchor: "black bob, amber eyes" }],
  });
  assert.ok(p.includes("Lena opens the door."));
  assert.ok(p.includes("Lena: black bob, amber eyes"));
  assert.ok(p.includes("Scene direction must not override these anchors"));
});

it("storyboards cost 50 stars per ordered panel", () => {
  assert.equal(productionCost("storyboard", 2), 100);
  assert.equal(productionCost("storyboard", 3), 150);
  assert.equal(productionCost("panel"), 50);
  assert.equal(productionCost("video"), 250);
});

it("two and three panel storyboards have distinct narrative beats", () => {
  assert.deepEqual(storyboardBeatLabels(2), ["Setup", "Consequence"]);
  assert.deepEqual(storyboardBeatLabels(3), ["Setup", "Turn", "Cliffhanger"]);
});

it("storyboard prompts preserve canon, cast and per-panel direction", () => {
  const prompts = buildStoryboardPrompts({
    storyTitle: "A Tale",
    dropText: "Lena opens the door. The room is empty.",
    style: "watercolor",
    scene: "blue hour",
    cast: [{ name: "Lena", anchor: "black bob, amber eyes" }],
    panelCount: 3,
    panelDirections: ["Her hand on the latch", "A wider view", "The empty chair"],
  });
  assert.equal(prompts.length, 3);
  assert.ok(prompts[0]?.includes("panel 1 of 3: Setup"));
  assert.ok(prompts[1]?.includes("panel 2 of 3: Turn"));
  assert.ok(prompts[2]?.includes("panel 3 of 3: Cliffhanger"));
  assert.ok(prompts[2]?.includes("The empty chair"));
  for (const prompt of prompts) {
    assert.ok(prompt.includes("Lena opens the door. The room is empty."));
    assert.ok(prompt.includes("Lena: black bob, amber eyes"));
    assert.ok(prompt.includes("not a collage or multiple frames"));
  }
});
