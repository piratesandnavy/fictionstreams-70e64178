// Notification shape used across the UI. Data now comes from the DB
// via `getSocialFn`; this file just exports the shared type.
export type NotificationType =
  | "stake_won"
  | "stake_lost"
  | "reply"
  | "follow"
  | "reaction"
  | "round_settled"
  | "branch_canon"
  | "system";

export type Notification = {
  id: string;
  type: NotificationType;
  actor?: string;
  storyId?: string;
  text: string;
  when: string;
  unread: boolean;
};
