export const COVER_REDESIGN_COST = 50;

export type CoverGenerationKind = "initial" | "redesign";

export function isJacketComplete(title: string, tagline: string, tagCount: number): boolean {
  return title.trim().length >= 3 && tagline.trim().length >= 8 && tagCount >= 1;
}

export function shouldAutoGenerateInitialCover(input: {
  step: number;
  draftLoaded: boolean;
  hasSavedCover: boolean;
  hasPreview: boolean;
  alreadyRequested: boolean;
}): boolean {
  return (
    input.step === 1 &&
    input.draftLoaded &&
    !input.hasSavedCover &&
    !input.hasPreview &&
    !input.alreadyRequested
  );
}

export function coverGenerationKind(hasCover: boolean): CoverGenerationKind {
  return hasCover ? "redesign" : "initial";
}
