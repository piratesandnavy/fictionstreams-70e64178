import { z } from "zod";

export const LOUNGE_EMOTIONS = [
  { kind: "gasp", icon: "😱" },
  { kind: "chills", icon: "🥶" },
  { kind: "fire", icon: "🔥" },
  { kind: "twist", icon: "🤯" },
  { kind: "dark", icon: "🖤" },
] as const;
export const loungeEmotion = z.enum(["gasp", "chills", "fire", "twist", "dark"]);
export const loungeReadInput = z.object({
  storyId: z.string().min(1).max(120),
  branchId: z.string().min(1).max(120).nullable(),
  page: z.number().int().min(0).max(10000).default(0),
});
export const loungePostInput = loungeReadInput
  .omit({ page: true })
  .extend({ text: z.string().trim().min(1).max(1000), emotion: loungeEmotion.nullable() });
export const loungeReactionInput = z.object({
  storyId: z.string().min(1).max(120),
  branchId: z.string().min(1).max(120),
  kind: loungeEmotion,
  remove: z.boolean(),
});
export const loungeKey = (storyId: string) => ["lounge", storyId] as const;
