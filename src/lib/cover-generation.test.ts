import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  COVER_REDESIGN_COST,
  coverGenerationKind,
  isJacketComplete,
  shouldAutoGenerateInitialCover,
} from "./cover-generation.ts";

describe("story cover rules", () => {
  it("charges exactly 50 coins for a redesign", () => {
    assert.equal(COVER_REDESIGN_COST, 50);
  });

  it("automatically generates the first cover on entering the cover step", () => {
    assert.equal(
      shouldAutoGenerateInitialCover({
        step: 1,
        draftLoaded: true,
        hasSavedCover: false,
        hasPreview: false,
        alreadyRequested: false,
      }),
      true,
    );
  });

  it("does not automatically replace an existing cover or repeat an attempt", () => {
    const base = { step: 1, draftLoaded: true, hasPreview: false };
    assert.equal(
      shouldAutoGenerateInitialCover({ ...base, hasSavedCover: true, alreadyRequested: false }),
      false,
    );
    assert.equal(
      shouldAutoGenerateInitialCover({ ...base, hasSavedCover: false, alreadyRequested: true }),
      false,
    );
  });

  it("treats only subsequent generations as paid redesigns", () => {
    assert.equal(coverGenerationKind(false), "initial");
    assert.equal(coverGenerationKind(true), "redesign");
  });

  it("reveals the opening drop only after title, tagline, and genre are present", () => {
    assert.equal(isJacketComplete("the neon drift", "the static was not noise", 1), true);
    assert.equal(isJacketComplete("the neon drift", "the static was not noise", 0), false);
  });
});
