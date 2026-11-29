// Maps database stake statuses onto the wallet display statuses.
// A row is only an open position while it is still pending: anything else
// (settled, refunded, or an unknown future state) must never count as staked.
export type WalletStatus = "active" | "won" | "lost" | "earned" | "refunded";

export function walletStatusFor(dbStatus: string): WalletStatus {
  switch (dbStatus) {
    case "pending":
      return "active";
    case "won":
      return "earned";
    case "lost":
      return "lost";
    case "refunded":
      return "refunded";
    default:
      return "refunded";
  }
}
