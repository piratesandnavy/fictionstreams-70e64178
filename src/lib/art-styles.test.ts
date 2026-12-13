import assert from "node:assert/strict";
import { it } from "node:test";
import {
  ART_STYLES,
  artStyleDirective,
  canUseArtStyle,
  isProArtStyle,
  PRO_ART_STYLE_IDS,
  resolveCharacterCardStyle,
  resolveCoverStyle,
} from "./art-styles.ts";

it("a non-Pro producer inherits the author's noir cover instead of a requested anime style", () => {
  assert.equal(resolveCharacterCardStyle({ coverStyle: "noir", chosenStyle: "anime", existingStyles: [], isPro: false }), "noir");
});

it("a Pro producer can choose anime for the first portrait", () => {
  assert.equal(resolveCharacterCardStyle({ coverStyle: "noir", chosenStyle: "anime", existingStyles: [], isPro: true }), "anime");
});

it("the first active portrait locks the production style for Pro and non-Pro producers", () => {
  for (const isPro of [false, true]) {
    assert.equal(resolveCharacterCardStyle({ coverStyle: "noir", chosenStyle: "anime", existingStyles: [{ status: "ready", style: "watercolor" }], isPro }), "watercolor");
  }
});

it("a generating portrait reserves its style and failed portraits do not", () => {
  assert.equal(resolveCharacterCardStyle({ coverStyle: "noir", chosenStyle: "anime", existingStyles: [{ status: "generating", style: "manga" }], isPro: true }), "manga");
  assert.equal(resolveCharacterCardStyle({ coverStyle: "noir", chosenStyle: "anime", existingStyles: [{ status: "failed", style: "manga" }], isPro: true }), "anime");
});

it("cover generation and story publishing resolve the same explicit or genre default style", () => {
  assert.equal(resolveCoverStyle(["fantasy"], "claymation"), "claymation");
  assert.equal(resolveCoverStyle(["fantasy"]), "manga");
  assert.equal(resolveCoverStyle(["literary"]), "watercolor");
});

it("all six requested additions are Pro-exclusive and have complete art direction", () => {
  assert.deepEqual(PRO_ART_STYLE_IDS, ["color-manga", "dark-fantasy", "cyberpunk", "graphic-novel", "oil-painting", "retro-sci-fi"]);
  for (const style of PRO_ART_STYLE_IDS) {
    assert.equal(isProArtStyle(style), true);
    assert.equal(canUseArtStyle(style, false), false);
    assert.equal(canUseArtStyle(style, true), true);
    assert.equal(ART_STYLES.find((item) => item.id === style)?.pro, true);
    assert.ok(artStyleDirective(style).length > 80);
  }
});

it("standard styles remain available without Pro", () => {
  assert.equal(canUseArtStyle("watercolor", false), true);
  assert.equal(isProArtStyle("manga"), false);
});

it("a Pro cover style resolves only for an active Pro selection", () => {
  assert.equal(resolveCoverStyle(["literary"], "color-manga", false), "watercolor");
  assert.equal(resolveCoverStyle(["literary"], "color-manga", true), "color-manga");
  assert.equal(resolveCoverStyle(["fantasy"], "retro-sci-fi", false), "manga");
  assert.equal(resolveCoverStyle(["fantasy"], "retro-sci-fi", true), "retro-sci-fi");
});

it("only Pro producers can choose a Pro variant before the shared style is locked", () => {
  assert.equal(resolveCharacterCardStyle({ coverStyle: "noir", chosenStyle: "oil-painting", existingStyles: [], isPro: false }), "noir");
  assert.equal(resolveCharacterCardStyle({ coverStyle: "noir", chosenStyle: "oil-painting", existingStyles: [], isPro: true }), "oil-painting");
});

it("portrait and scene prompts receive the full shared art direction", () => {
  assert.match(artStyleDirective("claymation"), /plasticine/);
});
