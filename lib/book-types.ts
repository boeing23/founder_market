import type { BidStatus, RoundStatus } from "./constants";

export type BookBidState = "WINNING" | "PARTIAL" | "OUTBID" | "VETOED" | "WON" | "LOST";

export type BookBid = {
  id: string;
  amount: number;
  cap: number;
  filled: number;
  note: string | null;
  anonymous: boolean;
  createdAt: string;
  status: BidStatus;
  state: BookBidState;
  mine: boolean;
  investor: {
    id: string | null; // null when hidden
    name: string;
    avatarUrl: string | null;
    firm: string | null;
    headline: string | null;
    thesis: string | null;
    checkMin: number | null;
    checkMax: number | null;
    sectors: string | null;
  };
};

export type BookQuestion = {
  id: string;
  body: string;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
  asker: { name: string; firm: string | null; avatarUrl: string | null };
};

export type Book = {
  round: {
    id: string;
    status: RoundStatus;
    closesAt: string | null;
    targetAmount: number;
    minCheck: number;
    floorCap: number;
    extended: boolean;
    clearingCap: number | null;
  };
  stats: {
    pctSubscribed: number;
    impliedCap: number | null;
    bidderCount: number;
    totalBid: number;
    totalFilled: number;
    raised: number | null; // set after finalize
  };
  bids: BookBid[];
  curve: { cap: number; cumulative: number }[];
  questions: BookQuestion[];
  viewer: { role: "FOUNDER" | "INVESTOR" | null; isOwner: boolean; myBidId: string | null };
};
