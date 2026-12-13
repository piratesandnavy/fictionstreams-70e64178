import assert from "node:assert/strict";
import { it } from "node:test";
import { artStyleDirective, resolveCharacterCardStyle, resolveCoverStyle } from "./art-styles.ts";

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

it("portrait and scene prompts receive the full shared art direction", () => {
  assert.match(artStyleDirective("claymation"), /plasticine/);
});
