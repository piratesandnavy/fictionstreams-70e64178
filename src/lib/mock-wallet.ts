export type WalletRow = {
  id: string;
  text: string;
  amount: number;
  status: "active" | "won" | "lost" | "earned";
  when: string;
};

export const walletBalance = 1240;

export const sparkline = [12, 18, 14, 22, 19, 28, 24, 31, 26, 34, 38, 36, 42];

export const staked: WalletRow[] = [
  { id: "w1", text: "a hand pressed against the passenger window from the outside...", amount: 40, status: "active", when: "2h ago" },
  { id: "w2", text: "the radio whispered my name, then my mother's...", amount: 25, status: "active", when: "5h ago" },
];

export const earned: WalletRow[] = [
  { id: "w3", text: "the neon sign of a motel bled pink across the windshield...", amount: 120, status: "earned", when: "yesterday" },
  { id: "w4", text: "room 4. the key was warm, like someone had been holding it for me.", amount: 65, status: "earned", when: "3d ago" },
];

export const history: WalletRow[] = [
  { id: "h1", text: "a hand pressed against the passenger window from the outside...", amount: 40, status: "active", when: "2h ago" },
  { id: "h2", text: "the radio whispered my name, then my mother's...", amount: 25, status: "active", when: "5h ago" },
  { id: "h3", text: "the neon sign of a motel bled pink...", amount: 120, status: "earned", when: "yesterday" },
  { id: "h4", text: "the dj's voice slurred into a language i almost recognized.", amount: 15, status: "lost", when: "2d ago" },
  { id: "h5", text: "room 4. the key was warm...", amount: 65, status: "earned", when: "3d ago" },
  { id: "h6", text: "the breathing stopped the moment i looked over.", amount: 10, status: "lost", when: "4d ago" },
];
