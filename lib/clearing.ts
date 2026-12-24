/**
 * Uniform-price auction for a pre-seed round.
 *
 * Bids compete on valuation cap (higher = better for the founder). Bids are
 * filled from the highest cap down until the target is reached. Every winner
 * invests at the same cap: the lowest cap among the filled bids.
 *
 * The same function powers the live "implied cap" preview and the final
 * clearing at finalize, so the two can never disagree.
 */

export type ClearingBid = {
  id: string;
  investorId: string;
  amount: number; // $
  cap: number; // $
  createdAt: Date | string | number;
};

export type Fill = {
  bidId: string;
  investorId: string;
  bidAmount: number;
  filled: number;
  cap: number;
  partial: boolean;
};

export type ClearingResult = {
  winners: Fill[];
  loserBidIds: string[];
  clearingCap: number | null;
  totalBid: number;
  totalFilled: number;
  /** total demand / target, as a percentage (can exceed 100) */
  pctSubscribed: number;
  oversubscribed: boolean;
  bidderCount: number;
};

const ts = (d: ClearingBid["createdAt"]) => new Date(d).getTime();

/** Highest cap first; ties go to the earlier bid. */
export function rankBids<T extends ClearingBid>(bids: T[]): T[] {
  return [...bids].sort((a, b) => b.cap - a.cap || ts(a.createdAt) - ts(b.createdAt));
}

export function clear(bids: ClearingBid[], target: number, minCheck: number): ClearingResult {
  const ranked = rankBids(bids);
  const winners: Fill[] = [];
  const loserBidIds: string[] = [];
  let remaining = target;

  for (const bid of ranked) {
    if (remaining <= 0) {
      loserBidIds.push(bid.id);
      continue;
    }
    const take = Math.min(bid.amount, remaining);
    // A partial fill smaller than the minimum check is dropped.
    if (take < minCheck && take < bid.amount) {
      loserBidIds.push(bid.id);
      continue;
    }
    winners.push({
      bidId: bid.id,
      investorId: bid.investorId,
      bidAmount: bid.amount,
      filled: take,
      cap: bid.cap,
      partial: take < bid.amount,
    });
    remaining -= take;
  }

  const totalBid = bids.reduce((s, b) => s + b.amount, 0);
  const totalFilled = winners.reduce((s, w) => s + w.filled, 0);

  return {
    winners,
    loserBidIds,
    clearingCap: winners.length ? Math.min(...winners.map((w) => w.cap)) : null,
    totalBid,
    totalFilled,
    pctSubscribed: target > 0 ? Math.round((totalBid / target) * 100) : 0,
    oversubscribed: totalBid > target,
    bidderCount: new Set(bids.map((b) => b.investorId)).size,
  };
}

/** Points for the demand curve: cumulative $ demanded at or above each cap. */
export function demandCurve(bids: ClearingBid[]): { cap: number; cumulative: number }[] {
  let cumulative = 0;
  return rankBids(bids).map((b) => {
    cumulative += b.amount;
    return { cap: b.cap, cumulative };
  });
}
