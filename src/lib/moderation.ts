import { z } from "zod";

/** Shown to anyone whose text is refused; deliberately vague so it cannot be used to tune around the check. */
export const MODERATION_MESSAGE = "This can't be posted — it breaks the community rules.";
export const MODERATION_UNAVAILABLE = "Couldn't check this against the community rules. Please try again.";

/** Must match the text written by resolve_content_report and guarded by protect_removed_branch_text. */
export const REMOVED_TEXT = "[Removed for breaking the community rules.]";
/** Must match the threshold inside file_content_report. Written drops never auto-hide: they carry votes and bets. */
export const AUTO_HIDE_REPORTS = 3;

export const BLOCKED_CATEGORIES = ["sexual_explicit", "sexual_minors", "hate", "real_person_harm", "harm_instructions"] as const;
export const moderationVerdict = z.object({ allowed: z.boolean(), category: z.enum(["none", ...BLOCKED_CATEGORIES]) });
export type ModerationVerdict = z.infer<typeof moderationVerdict>;

export type ModerationSurface = "story" | "visual" | "discussion";

/**
 * Decide whether text may be saved. `verdict` is null when the checker could not run:
 * writing still goes through (reader reports are the backstop), but directions that
 * would be turned into images or video are held until they can be checked.
 */
export function moderationDecision(verdict: ModerationVerdict | null, surface: ModerationSurface): { ok: true } | { ok: false; message: string } {
  if (!verdict) return surface === "visual" ? { ok: false, message: MODERATION_UNAVAILABLE } : { ok: true };
  // A named category always blocks, even if the model also said "allowed".
  if (!verdict.allowed || verdict.category !== "none") return { ok: false, message: MODERATION_MESSAGE };
  return { ok: true };
}

export const REPORT_REASONS = [
  { id: "sexual", label: "Sexually explicit" },
  { id: "minors", label: "Sexualises a minor" },
  { id: "hate", label: "Hate or slurs" },
  { id: "harassment", label: "Harassment or a real person" },
  { id: "violence", label: "Promotes real-world harm" },
  { id: "spam", label: "Spam or scam" },
  { id: "other", label: "Something else" },
] as const;
export const reportReason = z.enum(["sexual", "minors", "hate", "harassment", "violence", "spam", "other"]);
export const reportTarget = z.enum(["branch", "visual", "lounge_message"]);
export type ReportTarget = z.infer<typeof reportTarget>;

export const reportInput = z
  .object({ targetType: reportTarget, targetId: z.string().min(1).max(200), reason: reportReason, note: z.string().trim().max(500).optional() })
  .refine((v) => v.targetType === "branch" || z.string().uuid().safeParse(v.targetId).success, "invalid target");
export const resolveInput = z
  .object({ targetType: reportTarget, targetId: z.string().min(1).max(200), action: z.enum(["remove", "dismiss"]) })
  .refine((v) => v.targetType === "branch" || z.string().uuid().safeParse(v.targetId).success, "invalid target");
