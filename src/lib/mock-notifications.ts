export type NotificationType = "branch_won" | "reply" | "closing_soon" | "new_season" | "author_followed";

export type Notification = {
  id: string;
  type: NotificationType;
  actor?: string;
  storyId?: string;
  text: string;
  when: string;
  unread: boolean;
};

export const notifications: Notification[] = [
  {
    id: "n1",
    type: "branch_won",
    storyId: "the-neon-drift",
    text: "your branch won the round. +120 ★ returned.",
    when: "2h ago",
    unread: true,
  },
  {
    id: "n2",
    type: "reply",
    actor: "@mira",
    storyId: "the-neon-drift",
    text: "replied to your beat in *the neon drift*.",
    when: "4h ago",
    unread: true,
  },
  {
    id: "n3",
    type: "closing_soon",
    storyId: "the-long-quiet",
    text: "voting closes in 1h on *the long quiet*.",
    when: "5h ago",
    unread: true,
  },
  {
    id: "n4",
    type: "new_season",
    storyId: "saltwater-gospel",
    text: "season 01 of *saltwater gospel* opens in 6 days.",
    when: "yesterday",
    unread: false,
  },
  {
    id: "n5",
    type: "author_followed",
    actor: "@nyx",
    text: "started backing you.",
    when: "2d ago",
    unread: false,
  },
];
