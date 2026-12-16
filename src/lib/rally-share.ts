import { toast } from "sonner";
import { rallyMessage, rallyPath, rallyRole, rallyTimeLeft, rallyVotesNeeded } from "./rally";

/** Opens the phone's share sheet with the ready-made invite, or copies it where there is none. */
export async function shareRally(input: {
  storyId: string;
  storyTitle: string;
  branch: { id: string; text: string; author: string };
  viewerHandle: string | null | undefined;
  closesAt: string | null | undefined;
  voterCount: number;
}) {
  if (typeof window === "undefined") return;
  const url = `${window.location.origin}${rallyPath(input.storyId, input.branch.id, input.viewerHandle)}`;
  const text = rallyMessage({
    role: rallyRole(input.viewerHandle, input.branch.author),
    storyTitle: input.storyTitle,
    author: input.branch.author,
    text: input.branch.text,
    timeLeft: rallyTimeLeft(input.closesAt, Date.now()),
    votesNeeded: rallyVotesNeeded(input.voterCount),
  });
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ text, url });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      // no share target available; fall through to copying
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    toast.success("Rally invite copied — paste it to your friends");
  } catch {
    toast.error("Couldn't share the invite");
  }
}
