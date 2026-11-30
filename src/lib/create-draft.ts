export const CREATE_DRAFT_KEY = "fs:create-draft:v1";

/** Clear persisted content and form state together, even if storage is blocked. */
export function clearPublishedDraft(
  storage: Pick<Storage, "removeItem">,
  reset: () => void,
) {
  try {
    storage.removeItem(CREATE_DRAFT_KEY);
  } catch {
    // Device storage may be unavailable; the live form must still be cleared.
  } finally {
    reset();
  }
}