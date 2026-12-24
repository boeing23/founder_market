import "server-only";
import { prisma } from "./db";
import { clear, demandCurve } from "./clearing";
import { effectiveStatus } from "./round-state";
import type { Book, BookBid, BookBidState } from "./book-types";
import type { BidStatus, Role, RoundStatus } from "./constants";

const DEMAND_STATUSES = ["ACTIVE", "WON", "LOST"];

export type RoundCard = {
  id: string;
  status: RoundStatus;
  opensAt: Date | null;
  closesAt: Date | null;
  targetAmount: number;
  floorCap: number;
  pctSubscribed: number;
  impliedCap: number | null;
  bidderCount: number;
  totalBid: number;
  raised: number | null;
  founderName: string;
  founderAvatar: string | null;
  startup: {
    id: string;
    name: string;
    oneLiner: string;
    coverUrl: string | null;
    sector: string;
    subsector: string | null;
    location: string;
    stage: string;
  };
  pinnedMetric: { label: string; value: number; unit: string | null; source: string } | null;
};

export async function listRoundCards(): Promise<RoundCard[]> {
  const rounds = await prisma.round.findMany({
    where: { status: { not: "DRAFT" } },
    include: {
      startup: { include: { founder: { select: { name: true, avatarUrl: true } }, metrics: { where: { pinned: true }, take: 1 } } },
      bids: { where: { status: { in: DEMAND_STATUSES } } },
      allocations: { select: { amount: true } },
    },
    orderBy: { opensAt: "desc" },
  });

  return rounds.map((r) => {
    const status = effectiveStatus(r);
    const finalized = status === "FINALIZED";
    const live = clear(
      r.bids.filter((b) => b.status === "ACTIVE"),
      r.targetAmount,
      r.minCheck,
    );
    const totalDemand = r.bids.reduce((s, b) => s + b.amount, 0);
    const m = r.startup.metrics[0];
    return {
      id: r.id,
      status,
      opensAt: r.opensAt,
      closesAt: r.closesAt,
      targetAmount: r.targetAmount,
      floorCap: r.floorCap,
      pctSubscribed: finalized ? Math.round((totalDemand / r.targetAmount) * 100) : live.pctSubscribed,
      impliedCap: finalized ? r.clearingCap : live.clearingCap,
      bidderCount: finalized ? new Set(r.bids.map((b) => b.investorId)).size : live.bidderCount,
      totalBid: finalized ? totalDemand : live.totalBid,
      raised: finalized ? r.allocations.reduce((s, a) => s + a.amount, 0) : null,
      founderName: r.startup.founder.name,
      founderAvatar: r.startup.founder.avatarUrl,
      startup: {
        id: r.startup.id,
        name: r.startup.name,
        oneLiner: r.startup.oneLiner,
        coverUrl: r.startup.coverUrl,
        sector: r.startup.sector,
        subsector: r.startup.subsector,
        location: r.startup.location,
        stage: r.startup.stage,
      },
      pinnedMetric: m ? { label: m.label, value: m.value, unit: m.unit, source: m.source } : null,
    };
  });
}

export const isSF = (loc: string) => /san francisco|\bsf\b|soma|mission|tenderloin|dogpatch|presidio|bayview|sunset|richmond|hayes valley|castro/i.test(loc);

export type FeedQuery = { sector?: string; sub?: string; filter?: string; q?: string };

export function filterCards(cards: RoundCard[], { sector, sub, filter, q }: FeedQuery): RoundCard[] {
  let out = cards;
  if (sector) out = out.filter((c) => c.startup.sector === sector);
  if (sub) out = out.filter((c) => c.startup.subsector === sub);
  if (q) {
    const needle = q.toLowerCase();
    out = out.filter((c) =>
      [c.startup.name, c.startup.oneLiner, c.founderName, c.startup.sector, c.startup.subsector ?? "", c.startup.location]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }
  const open = (c: RoundCard) => c.status === "OPEN";
  switch (filter) {
    case "hot":
      return out.filter(open).sort((a, b) => b.bidderCount - a.bidderCount || b.pctSubscribed - a.pctSubscribed);
    case "nearly":
      return out.filter((c) => open(c) && c.pctSubscribed >= 60 && c.pctSubscribed < 100).sort((a, b) => b.pctSubscribed - a.pctSubscribed);
    case "new":
      return out.filter(open).sort((a, b) => (b.opensAt?.getTime() ?? 0) - (a.opensAt?.getTime() ?? 0));
    case "closing":
      return out.filter(open).sort((a, b) => (a.closesAt?.getTime() ?? 0) - (b.closesAt?.getTime() ?? 0));
    case "sf":
      return out.filter((c) => isSF(c.startup.location));
    case "funded":
      return out.filter((c) => c.status === "FINALIZED");
    default:
      // open first, then closed, then funded
      const rank = { OPEN: 0, CLOSED: 1, FINALIZED: 2, DRAFT: 3 } as const;
      return [...out].sort((a, b) => rank[a.status] - rank[b.status] || b.pctSubscribed - a.pctSubscribed);
  }
}

export async function getRoundDetail(id: string) {
  const round = await prisma.round.findUnique({
    where: { id },
    include: {
      startup: {
        include: {
          founder: { select: { id: true, name: true, avatarUrl: true } },
          team: { orderBy: { order: "asc" } },
          metrics: { orderBy: [{ pinned: "desc" }, { asOf: "desc" }] },
        },
      },
    },
  });
  if (!round) return null;
  return { ...round, effectiveStatus: effectiveStatus(round) };
}

export async function getBook(roundId: string, viewer: { id: string; role: Role } | null): Promise<Book | null> {
  const round = await prisma.round.findUnique({
    where: { id: roundId },
    include: {
      startup: { select: { founderId: true } },
      bids: {
        where: { status: { not: "WITHDRAWN" } },
        include: {
          investor: {
            select: { id: true, name: true, avatarUrl: true, firm: true, headline: true, thesis: true, checkMin: true, checkMax: true, sectors: true },
          },
        },
      },
      allocations: true,
      questions: { include: { asker: { select: { name: true, firm: true, avatarUrl: true } } }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!round) return null;

  const status = effectiveStatus(round);
  const isOwner = viewer?.id === round.startup.founderId;
  const finalized = status === "FINALIZED";

  const active = round.bids.filter((b) => b.status === "ACTIVE");
  const result = clear(active, round.targetAmount, round.minCheck);
  const fillByBid = new Map(result.winners.map((w) => [w.bidId, w]));
  const allocByInvestor = new Map(round.allocations.map((a) => [a.investorId, a]));
  const demand = round.bids.filter((b) => DEMAND_STATUSES.includes(b.status));

  const bids: BookBid[] = round.bids.map((b) => {
    let state: BookBidState;
    let filled = 0;
    if (b.status === "VETOED") state = "VETOED";
    else if (b.status === "WON") {
      state = "WON";
      filled = allocByInvestor.get(b.investorId)?.amount ?? 0;
    } else if (b.status === "LOST") state = "LOST";
    else {
      const f = fillByBid.get(b.id);
      state = f ? (f.partial ? "PARTIAL" : "WINNING") : "OUTBID";
      filled = f?.filled ?? 0;
    }
    const mine = viewer?.id === b.investorId;
    const hidden = b.anonymous && !isOwner && !mine;
    return {
      id: b.id,
      amount: b.amount,
      cap: b.cap,
      filled,
      note: b.note,
      anonymous: b.anonymous,
      createdAt: b.createdAt.toISOString(),
      status: b.status as BidStatus,
      state,
      mine,
      investor: hidden
        ? { id: null, name: "Anonymous investor", avatarUrl: null, firm: null, headline: null, thesis: null, checkMin: null, checkMax: null, sectors: null }
        : b.investor,
    };
  });

  // VETOED bids are visible to the owner (to undo) and to the bidder; hidden from everyone else.
  const visible = bids
    .filter((b) => b.status !== "VETOED" || isOwner || b.mine)
    .sort((a, b) => b.cap - a.cap || a.createdAt.localeCompare(b.createdAt));

  const totalDemand = demand.reduce((s, b) => s + b.amount, 0);

  return {
    round: {
      id: round.id,
      status,
      closesAt: round.closesAt?.toISOString() ?? null,
      targetAmount: round.targetAmount,
      minCheck: round.minCheck,
      floorCap: round.floorCap,
      extended: round.extended,
      clearingCap: round.clearingCap,
    },
    stats: finalized
      ? {
          pctSubscribed: Math.round((totalDemand / round.targetAmount) * 100),
          impliedCap: round.clearingCap,
          bidderCount: new Set(demand.map((b) => b.investorId)).size,
          totalBid: totalDemand,
          totalFilled: round.allocations.reduce((s, a) => s + a.amount, 0),
          raised: round.allocations.reduce((s, a) => s + a.amount, 0),
        }
      : {
          pctSubscribed: result.pctSubscribed,
          impliedCap: result.clearingCap,
          bidderCount: result.bidderCount,
          totalBid: result.totalBid,
          totalFilled: result.totalFilled,
          raised: null,
        },
    bids: visible,
    curve: demandCurve(finalized ? demand : active),
    questions: round.questions.map((q) => ({
      id: q.id,
      body: q.body,
      answer: q.answer,
      answeredAt: q.answeredAt?.toISOString() ?? null,
      createdAt: q.createdAt.toISOString(),
      asker: q.asker,
    })),
    viewer: {
      role: viewer?.role ?? null,
      isOwner,
      myBidId: round.bids.find((b) => b.investorId === viewer?.id && b.status !== "WITHDRAWN")?.id ?? null,
    },
  };
}
