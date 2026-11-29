import type { WalletStatus } from "./wallet-status";

export type { WalletStatus };

export type WalletRow = {
  id: string;
  text: string;
  amount: number;
  status: WalletStatus;
  when: string;
  storyId?: string;
  branchId?: string;
};

// seed entries — initial ledger state for first-time visitors
export const seededLedger: WalletRow[] = [
  {
    id: "seed-1",
    text: "a hand pressed against the passenger window from the outside...",
    amount: 40,
    status: "active",
    when: "2h ago",
    storyId: "the-neon-drift",
    branchId: "p2",
  },
  {
    id: "seed-2",
    text: "the radio whispered my name, then my mother's...",
    amount: 25,
    status: "active",
    when: "5h ago",
    storyId: "the-neon-drift",
    branchId: "p3",
  },
  {
    id: "seed-3",
    text: "the neon sign of a motel bled pink across the windshield...",
    amount: 120,
    status: "earned",
    when: "yesterday",
    storyId: "the-neon-drift",
    branchId: "c3",
  },
  {
    id: "seed-4",
    text: "room 4. the key was warm, like someone had been holding it for me.",
    amount: 65,
    status: "earned",
    when: "3d ago",
    storyId: "the-neon-drift",
    branchId: "c4",
  },
  {
    id: "seed-5",
    text: "the dj's voice slurred into a language i almost recognized.",
    amount: 15,
    status: "lost",
    when: "2d ago",
    storyId: "the-neon-drift",
  },
  {
    id: "seed-6",
    text: "the breathing stopped the moment i looked over.",
    amount: 10,
    status: "lost",
    when: "4d ago",
    storyId: "the-neon-drift",
  },
];

export const STARTING_BALANCE = 1240;

export const sparkline = [12, 18, 14, 22, 19, 28, 24, 31, 26, 34, 38, 36, 42];
