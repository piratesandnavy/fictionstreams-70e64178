/** Pure guards shared by server functions; keep free of server-only imports so they stay testable. */

const PROJECT_ID = "ed6c3840-63ab-48a9-9830-e38c16d2756a";
export const PRIMARY_ORIGIN = "https://www.fictionstreams.com";
const TRUSTED_ORIGINS = new Set([PRIMARY_ORIGIN, "https://fictionstreams.com", "https://fictionstreams.lovable.app"]);
const PREVIEW_ORIGIN = new RegExp(`^https://[a-z0-9-]*${PROJECT_ID}[a-z0-9-]*\\.(lovable\\.app|lovableproject\\.com)$`);

/** Payment return links may only point at this app; anything else falls back to the primary site. */
export function safeReturnOrigin(origin: string | null | undefined): string {
  if (!origin) return PRIMARY_ORIGIN;
  if (TRUSTED_ORIGINS.has(origin) || PREVIEW_ORIGIN.test(origin) || /^http:\/\/localhost:\d+$/.test(origin)) return origin;
  return PRIMARY_ORIGIN;
}

type InvitationTarget = { invitee_user_id: string | null; invitee_handle: string | null; invitee_email: string | null };
type InvitationViewer = { userId: string; handle: string | null; email: string | null };

/** An invite addressed to an account, handle or email is only for that person; open links have no target. */
export function invitationBelongsTo(inv: InvitationTarget, viewer: InvitationViewer): boolean {
  if (inv.invitee_user_id) return inv.invitee_user_id === viewer.userId;
  if (inv.invitee_handle) return !!viewer.handle && viewer.handle.toLowerCase() === inv.invitee_handle.toLowerCase();
  if (inv.invitee_email) return !!viewer.email && viewer.email.toLowerCase() === inv.invitee_email.toLowerCase();
  return true;
}

/** The saved cast belongs to the story's writers: its creator and invited co-authors or editors, never viewers or other readers. */
export function canEditStoryCast(userId: string, authorId: string | null | undefined, collaboratorRole: string | null | undefined): boolean {
  if (!userId) return false;
  return authorId === userId || collaboratorRole === "co_author" || collaboratorRole === "editor";
}
