"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import type { Book } from "@/lib/book-types";
import { clear } from "@/lib/clearing";
import { money, timeLeft } from "@/lib/format";
import { placeBid, withdrawBid } from "@/app/actions/investor";
import { ProgressBar } from "@/components/ui";
import { useBook } from "./useBook";

export function FundingPanel({ roundId, initial }: { roundId: string; initial: Book }) {
  const { data } = useBook(roundId, initial);
  const book = data ?? initial;
  const { round, stats, viewer } = book;
  const left = timeLeft(round.closesAt);
  const myBid = book.bids.find((b) => b.mine);

  return (
    <div className="space-y-5">
      <ProgressBar pct={round.status === "FINALIZED" ? 100 : stats.pctSubscribed} className="h-2 rounded-full" />

      {round.status === "FINALIZED" ? (
        <div>
          <p className="text-4xl font-bold text-brand tabular">{money(stats.raised)}</p>
          <p className="text-muted">raised at a {money(stats.impliedCap)} cap</p>
        </div>
      ) : (
        <div>
          <p className="text-4xl font-bold text-brand tabular">{money(stats.totalBid)}</p>
          <p className="text-muted tabular">bid toward {money(round.targetAmount)} target</p>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
        <Stat label="subscribed" value={`${stats.pctSubscribed}%`} />
        <Stat label={stats.bidderCount === 1 ? "bidder" : "bidders"} value={String(stats.bidderCount)} />
        <Stat label={round.status === "FINALIZED" ? "clearing cap" : "implied cap"} value={money(stats.impliedCap)} accent />
        <Stat label={round.status === "OPEN" ? left.unit : "status"} value={round.status === "OPEN" ? left.value : round.status === "FINALIZED" ? "Funded" : "Closed"} />
      </dl>

      <p className="rounded-lg bg-soft px-3 py-2 text-xs text-muted">
        Post-money SAFE · min check {money(round.minCheck)} · floor cap {money(round.floorCap)}. Highest caps fill the round, and every winner gets
        the same cap.
      </p>

      {viewer.isOwner ? (
        <Link href={`/founder/rounds/${roundId}`} className="btn-dark w-full">
          Manage this round
        </Link>
      ) : round.status === "OPEN" ? (
        viewer.role === "INVESTOR" ? (
          <BidForm book={book} roundId={roundId} />
        ) : viewer.role === "FOUNDER" ? (
          <p className="rounded-lg border border-line p-3 text-sm text-muted">You&apos;re signed in as a founder. Log in with an investor account to bid.</p>
        ) : (
          <Link href={`/login?next=/rounds/${roundId}`} className="btn-primary w-full text-base">
            Log in to bid
          </Link>
        )
      ) : round.status === "CLOSED" ? (
        <p className="rounded-lg border border-line p-3 text-sm">Bidding has closed. The founder is reviewing bids and finalizing the round.</p>
      ) : (
        myBid && (
          <p className={`rounded-lg p-3 text-sm ${myBid.state === "WON" ? "bg-brand/10 text-brand-ink" : "bg-soft text-muted"}`}>
            {myBid.state === "WON" ? `You're in: ${money(myBid.filled)} at a ${money(round.clearingCap)} cap.` : "Your bid wasn't filled this time."}
          </p>
        )
      )}
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <dd className={`text-2xl font-semibold tabular ${accent ? "text-brand-ink" : ""}`}>{value}</dd>
      <dt className="text-sm text-muted">{label}</dt>
    </div>
  );
}

function BidForm({ book, roundId }: { book: Book; roundId: string }) {
  const { round, stats } = book;
  const mine = book.bids.find((b) => b.mine);
  const vetoed = mine?.status === "VETOED";
  const [amount, setAmount] = useState(String(mine?.amount ?? round.minCheck));
  const [cap, setCap] = useState(String(mine?.cap ?? Math.max(round.floorCap, stats.impliedCap ?? round.floorCap)));
  const [note, setNote] = useState(mine?.note ?? "");
  const [anonymous, setAnonymous] = useState(mine?.anonymous ?? false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const { mutate } = useBook(roundId);

  const a = Number(amount) || 0;
  const c = Number(cap) || 0;

  // "If the round closed now" preview, using the same clearing function as the server.
  const preview = useMemo(() => {
    if (a <= 0 || c <= 0) return null;
    const others = book.bids
      .filter((b) => !b.mine && (b.state === "WINNING" || b.state === "PARTIAL" || b.state === "OUTBID"))
      .map((b) => ({ id: b.id, investorId: b.investor.id ?? b.id, amount: b.amount, cap: b.cap, createdAt: b.createdAt }));
    const r = clear([...others, { id: "me", investorId: "me", amount: a, cap: c, createdAt: new Date().toISOString() }], round.targetAmount, round.minCheck);
    const me = r.winners.find((w) => w.bidId === "me");
    const lowestWinning = r.winners.length ? Math.min(...r.winners.filter((w) => w.bidId !== "me").map((w) => w.cap)) : null;
    return { me, clearingCap: r.clearingCap, lowestWinning };
  }, [a, c, book.bids, round.targetAmount, round.minCheck]);

  const errors: string[] = [];
  if (a && a < round.minCheck) errors.push(`Minimum check is ${money(round.minCheck)}`);
  if (a > round.targetAmount) errors.push(`Max bid is the ${money(round.targetAmount)} target`);
  if (c && c < round.floorCap) errors.push(`Cap must be at least the ${money(round.floorCap)} floor`);

  const submit = () =>
    start(async () => {
      const r = await placeBid(roundId, { amount: a, cap: c, note, anonymous });
      setMsg(r.ok ? { ok: true, text: mine ? "Bid updated" : "Bid placed. You're on the book." } : { ok: false, text: r.error });
      mutate();
    });

  if (vetoed) return <p className="rounded-lg border border-line p-3 text-sm text-muted">The founder has declined to include you in this round.</p>;

  return (
    <form
      className="space-y-3 rounded-xl border border-line p-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <p className="font-semibold">{mine ? "Update your bid" : "Place a bid"}</p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="amount">
            Check size
          </label>
          <input id="amount" className="field tabular" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))} />
          <p className="hint tabular">{money(a)}</p>
        </div>
        <div>
          <label className="label" htmlFor="cap">
            Valuation cap
          </label>
          <input id="cap" className="field tabular" inputMode="numeric" value={cap} onChange={(e) => setCap(e.target.value.replace(/[^\d]/g, ""))} />
          <p className="hint tabular">{money(c)}</p>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="note">
          Note to founder <span className="font-normal text-muted">(optional)</span>
        </label>
        <input id="note" className="field" maxLength={280} placeholder="How you'd help: intros, hiring, expertise" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="h-4 w-4 accent-[var(--brand)]" />
        Bid anonymously (the founder still sees who you are)
      </label>

      {errors.length > 0 ? (
        <p className="text-sm text-danger">{errors[0]}</p>
      ) : (
        preview && (
          <div className={`rounded-lg px-3 py-2 text-sm ${preview.me ? "bg-brand/10 text-brand-ink" : "bg-warn/10 text-warn"}`}>
            <p className="font-medium">If the round closed now:</p>
            {preview.me ? (
              <p>
                You&apos;re in for {money(preview.me.filled)}
                {preview.me.partial ? " (partial fill)" : ""} at a {money(preview.clearingCap)} cap.
              </p>
            ) : (
              <p>Outbid. Bids above {money(preview.lowestWinning)} fill the round. Raise your cap to get in.</p>
            )}
          </div>
        )
      )}

      <button disabled={pending || errors.length > 0 || !a || !c} className="btn-primary w-full text-base">
        {pending ? "Submitting…" : mine ? "Update bid" : `Bid ${money(a)} at ${money(c)}`}
      </button>
      {mine && mine.status === "ACTIVE" && (
        <button
          type="button"
          disabled={pending}
          className="w-full text-sm text-muted hover:text-danger"
          onClick={() =>
            start(async () => {
              const r = await withdrawBid(roundId);
              setMsg(r.ok ? { ok: true, text: "Bid withdrawn" } : { ok: false, text: r.error });
              mutate();
            })
          }
        >
          Withdraw my bid
        </button>
      )}
      {msg && (
        <p role="status" className={`text-sm ${msg.ok ? "text-brand-ink" : "text-danger"}`}>
          {msg.text}
        </p>
      )}
    </form>
  );
}
