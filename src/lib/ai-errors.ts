export type AiErrorKind = "resting" | "busy" | "failed";

/** Turn a raw AI gateway error into calm, user-facing copy. Never leaks JSON or codes. */
export function friendlyAiError(raw: unknown): { kind: AiErrorKind; message: string } {
  const msg = (raw instanceof Error ? raw.message : String(raw ?? "")).toLowerCase();
  if (msg.includes("402") || msg.includes("credit") || msg.includes("payment_required")) {
    return { kind: "resting", message: "the ai cover studio is resting right now. your draft is safe — upload your own cover or skip and add art later." };
  }
  if (msg.includes("429") || msg.includes("rate")) {
    return { kind: "busy", message: "the cover studio is busy. give it a moment and try again." };
  }
  return { kind: "failed", message: "we couldn't draw this cover. your draft is safe — try again, upload your own, or skip for now." };
}
