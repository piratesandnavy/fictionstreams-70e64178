import { describe, expect, it } from "bun:test";
import { pickQuorumWinner } from "@/lib/quorum";

describe("canon quorum", () => {
  it("does not pick a branch with fewer than 3 distinct voters, even with many stars", () => {
    expect(pickQuorumWinner([{ branchId: "a", total: 500, voterCount: 2 }])).toBeUndefined();
  });
  it("picks a branch once 3 distinct voters back it", () => {
    expect(pickQuorumWinner([
      { branchId: "a", total: 500, voterCount: 2 },
      { branchId: "b", total: 15, voterCount: 3 },
    ])).toBe("b");
  });
  it("among quorum branches, the most stars wins", () => {
    expect(pickQuorumWinner([
      { branchId: "a", total: 20, voterCount: 4 },
      { branchId: "b", total: 40, voterCount: 3 },
    ])).toBe("b");
  });
});
