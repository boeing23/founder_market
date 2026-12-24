import { describe, expect, it } from "vitest";
import { clear, demandCurve, type ClearingBid } from "./clearing";

let n = 0;
const bid = (investorId: string, amount: number, cap: number, t = n++): ClearingBid => ({
  id: `b-${investorId}`,
  investorId,
  amount,
  cap,
  createdAt: new Date(2026, 0, 1, 0, 0, t),
});

describe("clear", () => {
  it("fills highest caps first and everyone gets the lowest winning cap", () => {
    const r = clear(
      [bid("a", 200_000, 8_000_000), bid("b", 200_000, 12_000_000), bid("c", 100_000, 10_000_000), bid("d", 100_000, 6_000_000)],
      500_000,
      25_000,
    );
    expect(r.winners.map((w) => w.investorId)).toEqual(["b", "c", "a"]);
    expect(r.clearingCap).toBe(8_000_000);
    expect(r.totalFilled).toBe(500_000);
    expect(r.loserBidIds).toEqual(["b-d"]);
    expect(r.pctSubscribed).toBe(120);
    expect(r.oversubscribed).toBe(true);
  });

  it("partially fills the bid that crosses the target", () => {
    const r = clear([bid("a", 300_000, 10_000_000), bid("b", 300_000, 9_000_000)], 500_000, 25_000);
    expect(r.winners[1]).toMatchObject({ investorId: "b", filled: 200_000, partial: true });
    expect(r.clearingCap).toBe(9_000_000);
  });

  it("drops a partial fill smaller than the minimum check", () => {
    const r = clear([bid("a", 490_000, 10_000_000), bid("b", 100_000, 9_000_000)], 500_000, 25_000);
    expect(r.winners.map((w) => w.investorId)).toEqual(["a"]);
    expect(r.totalFilled).toBe(490_000);
    expect(r.clearingCap).toBe(10_000_000);
    expect(r.loserBidIds).toEqual(["b-b"]);
  });

  it("undersubscribed: every bid wins at the lowest cap", () => {
    const r = clear([bid("a", 100_000, 10_000_000), bid("b", 50_000, 7_000_000)], 500_000, 25_000);
    expect(r.winners).toHaveLength(2);
    expect(r.clearingCap).toBe(7_000_000);
    expect(r.pctSubscribed).toBe(30);
    expect(r.oversubscribed).toBe(false);
  });

  it("breaks cap ties by earliest bid", () => {
    const r = clear([bid("late", 300_000, 8_000_000, 100), bid("early", 300_000, 8_000_000, 1)], 300_000, 25_000);
    expect(r.winners.map((w) => w.investorId)).toEqual(["early"]);
  });

  it("handles no bids", () => {
    const r = clear([], 500_000, 25_000);
    expect(r.winners).toEqual([]);
    expect(r.clearingCap).toBeNull();
    expect(r.pctSubscribed).toBe(0);
  });

  it("vetoed bids are excluded by the caller, so the next bid moves up", () => {
    const all = [bid("a", 300_000, 12_000_000), bid("b", 300_000, 10_000_000), bid("c", 300_000, 9_000_000)];
    const r = clear(all.filter((b) => b.investorId !== "a"), 500_000, 25_000);
    expect(r.winners.map((w) => w.investorId)).toEqual(["b", "c"]);
    expect(r.clearingCap).toBe(9_000_000);
  });
});

describe("demandCurve", () => {
  it("accumulates demand from the highest cap down", () => {
    expect(demandCurve([bid("a", 100, 5), bid("b", 200, 9)])).toEqual([
      { cap: 9, cumulative: 200 },
      { cap: 5, cumulative: 300 },
    ]);
  });
});
