/** Browser-safe helpers for sharing collaborator invite links. */
export function inviteUrl(token: string): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "https://www.fictionstreams.com";
  return `${origin}/invite/${token}`;
}

/** Native share sheet on phones, clipboard elsewhere. Returns what happened. */
export async function shareInviteLink(token: string, storyTitle?: string): Promise<"shared" | "copied" | "failed"> {
  const url = inviteUrl(token);
  const text = `join me as a co-writer on "${storyTitle ?? "my story"}" on fiction streams`;
  const nav = typeof navigator !== "undefined" ? navigator : undefined;
  const isTouch = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
  if (nav?.share && isTouch) {
    try {
      await nav.share({ title: storyTitle, text, url });
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "shared";
    }
  }
  try {
    await nav?.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}

export const ROLE_LABEL = { co_author: "co-author", editor: "editor", viewer: "viewer" } as const;
