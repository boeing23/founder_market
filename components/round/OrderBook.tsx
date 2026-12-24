"use client";

import { useTransition } from "react";
import type { Book, BookBid } from "@/lib/book-types";
import { ago, money } from "@/lib/format";
import { setVeto } from "@/app/actions/founder";
import { Avatar, Badge } from "@/components/ui";
import { DemandChart } from "./DemandChart";
import { useBook } from "./useBook";

const STATE: Record<BookBid["state"], { label: string; tone: "brand" | "warn" | "neutral" | "danger" | "dark" }> = {
  WINNING: { label: "In the round", tone: "brand" },
  PARTIAL: { label: "Partial fill", tone: "warn" },
  OUTBID: { label: "Outbid", tone: "neutral" },
  VETOED: { label: "Declined", tone: "danger" },
  WON: { label: "Won", tone: "dark" },
  LOST: { label: "Not filled", tone: "neutral" },
};

export function OrderBook({ roundId, initial, manage = false }: { roundId: string; initial: Book; manage?: boolean }) {
  const { data, mutate } = useBook(roundId, initial);
  const book = data ?? initial;
  const [pending, start] = useTransition();
  const canVeto = manage && book.viewer.isOwner && (book.round.status === "OPEN" || book.round.status === "CLOSED");

  return (
    <div className="space-y-6">
      <DemandChart curve={book.curve} target={book.round.targetAmount} floorCap={book.round.floorCap} impliedCap={book.stats.impliedCap} />

      {book.bids.length === 0 ? (
        <p className="text-muted">No bids yet.</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {book.bids.map((b) => (
            <li key={b.id} className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-start ${b.mine ? "bg-brand/5" : ""} ${b.state === "VETOED" ? "opacity-60" : ""}`}>
              <div className="flex min-w-0 flex-1 gap-3">
                <Avatar name={b.investor.name} src={b.investor.avatarUrl} size={36} />
                <div className="min-w-0">
                  <p className="font-medium">
                    {b.investor.name}
                    {b.investor.firm && <span className="font-normal text-muted"> · {b.investor.firm}</span>}
                    {b.mine && <span className="ml-2 text-xs font-semibold text-brand-ink">YOU</span>}
                    {b.anonymous && (manage || b.mine) && <span className="ml-2 text-xs text-muted">(anonymous to the public)</span>}
                  </p>
                  {manage && b.investor.headline && <p className="text-sm text-muted">{b.investor.headline}</p>}
                  {b.note && <p className="mt-1 text-sm">&ldquo;{b.note}&rdquo;</p>}
                  {manage && b.investor.thesis && <p className="mt-1 text-xs text-muted">Thesis: {b.investor.thesis}</p>}
                  {manage && (b.investor.checkMin || b.investor.checkMax) && (
                    <p className="text-xs text-muted">
                      Typical check {money(b.investor.checkMin)}–{money(b.investor.checkMax)}
                      {b.investor.sectors ? ` · ${b.investor.sectors}` : ""}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-muted">{ago(b.createdAt)}</p>
                </div>
              </div>
              <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-1.5">
                <p className="text-right tabular">
                  <span className="font-semibold">{money(b.amount)}</span>
                  <span className="text-muted"> @ </span>
                  <span className="font-semibold">{money(b.cap)}</span>
                </p>
                <Badge tone={STATE[b.state].tone}>
                  {STATE[b.state].label}
                  {(b.state === "PARTIAL" || (b.state === "WON" && b.filled < b.amount)) && ` · ${money(b.filled)}`}
                </Badge>
                {canVeto && (b.status === "ACTIVE" || b.status === "VETOED") && (
                  <button
                    disabled={pending}
                    onClick={() =>
                      start(async () => {
                        await setVeto(b.id, b.status === "ACTIVE");
                        mutate();
                      })
                    }
                    className="text-xs font-medium text-muted underline-offset-2 hover:text-ink hover:underline"
                  >
                    {b.status === "ACTIVE" ? "Decline investor" : "Undo decline"}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
