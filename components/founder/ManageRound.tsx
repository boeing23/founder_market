"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Book } from "@/lib/book-types";
import { money, timeLeft } from "@/lib/format";
import { closeRoundEarly, extendRound, finalizeRound, publishRound } from "@/app/actions/founder";
import type { ActionResult } from "@/app/actions/result";
import { ProgressBar } from "@/components/ui";
import { useBook } from "@/components/round/useBook";

export function ManageRound({ roundId, initial }: { roundId: string; initial: Book }) {
  const router = useRouter();
  const { data, mutate } = useBook(roundId, initial);
  const book = data ?? initial;
  const { round, stats } = book;
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [days, setDays] = useState(7);

  const act = (fn: () => Promise<ActionResult<unknown>>) =>
    start(async () => {
      const r = await fn();
      setError(r.ok ? null : r.error);
      setConfirmClose(false);
      await mutate();
      router.refresh();
    });

  const winners = book.bids.filter((b) => b.state === "WINNING" || b.state === "PARTIAL");
  const won = book.bids.filter((b) => b.state === "WON");

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="rounded-2xl border border-line p-6">
        {round.status === "FINALIZED" ? (
          <>
            <p className="text-sm font-medium text-brand-ink">Round funded 🎉</p>
            <p className="mt-1 text-4xl font-bold tabular">
              You raised {money(stats.raised)} at a {money(round.clearingCap)} cap
            </p>
            <p className="mt-1 text-muted">
              From {won.length} investor{won.length === 1 ? "" : "s"} · {stats.pctSubscribed}% subscribed
            </p>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline gap-x-3">
              <p className="text-4xl font-bold text-brand tabular">{money(stats.totalBid)}</p>
              <p className="text-muted tabular">bid of {money(round.targetAmount)} target</p>
            </div>
            <ProgressBar pct={stats.pctSubscribed} className="mt-4 h-2 rounded-full" />
            <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <S k="subscribed" v={`${stats.pctSubscribed}%`} />
              <S k="bidders" v={String(stats.bidderCount)} />
              <S k="implied cap" v={money(stats.impliedCap)} accent />
              <S k={round.status === "OPEN" ? timeLeft(round.closesAt).unit : "status"} v={round.status === "OPEN" ? timeLeft(round.closesAt).value : round.status === "DRAFT" ? "Draft" : "Closed"} />
            </dl>
          </>
        )}
      </div>

      <div className="rounded-2xl border border-line p-6">
        <p className="font-semibold">Next step</p>

        {round.status === "DRAFT" && (
          <div className="mt-3 space-y-3">
            <p className="text-sm text-muted">Your profile is saved but investors can&apos;t see it yet.</p>
            <select className="field" value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Round duration">
              {[3, 5, 7, 10, 14].map((d) => (
                <option key={d} value={d}>
                  Open for {d} days
                </option>
              ))}
            </select>
            <button disabled={pending} className="btn-primary w-full" onClick={() => act(() => publishRound(roundId, days))}>
              Publish & open bidding
            </button>
          </div>
        )}

        {round.status === "OPEN" && (
          <div className="mt-3 space-y-3">
            <p className="text-sm text-muted">
              Bidding is live. It closes automatically in {timeLeft(round.closesAt).text.replace(" left", "")}. You can close early once you&apos;re happy
              with demand.
            </p>
            {confirmClose ? (
              <div className="space-y-2 rounded-lg bg-soft p-3">
                <p className="text-sm">Close bidding now? Investors won&apos;t be able to bid or change bids.</p>
                <div className="flex gap-2">
                  <button disabled={pending} className="btn-dark flex-1" onClick={() => act(() => closeRoundEarly(roundId))}>
                    Yes, close bidding
                  </button>
                  <button className="btn-outline" onClick={() => setConfirmClose(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button className="btn-dark w-full" onClick={() => setConfirmClose(true)}>
                Close bidding early
              </button>
            )}
            {!round.extended && stats.pctSubscribed < 100 && (
              <button disabled={pending} className="btn-outline w-full" onClick={() => act(() => extendRound(roundId, 3))}>
                Extend 3 days (once)
              </button>
            )}
          </div>
        )}

        {round.status === "CLOSED" && (
          <div className="mt-3 space-y-3">
            {winners.length ? (
              <>
                <p className="text-sm text-muted">If you finalize now:</p>
                <ul className="divide-y divide-line rounded-lg border border-line text-sm">
                  {winners.map((w) => (
                    <li key={w.id} className="flex justify-between px-3 py-2 tabular">
                      <span>{w.investor.name}</span>
                      <span className="font-medium">{money(w.filled)}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-sm tabular">
                  <span className="font-semibold">{money(stats.totalFilled)}</span> at a <span className="font-semibold">{money(stats.impliedCap)}</span> cap
                  for everyone.
                </p>
                <button disabled={pending} className="btn-primary w-full text-base" onClick={() => act(() => finalizeRound(roundId))}>
                  {pending ? "Finalizing…" : "Finalize round"}
                </button>
              </>
            ) : (
              <p className="text-sm text-muted">No active bids to accept.</p>
            )}
            {!round.extended && stats.pctSubscribed < 100 && (
              <button disabled={pending} className="btn-outline w-full" onClick={() => act(() => extendRound(roundId, 3))}>
                Reopen for 3 more days (once)
              </button>
            )}
            <p className="text-xs text-muted">Decline any investor below before finalizing. The next bid moves up automatically.</p>
          </div>
        )}

        {round.status === "FINALIZED" && (
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line text-sm">
            {won.map((w) => (
              <li key={w.id} className="flex justify-between px-3 py-2 tabular">
                <span>
                  {w.investor.name}
                  {w.investor.firm && <span className="text-muted"> · {w.investor.firm}</span>}
                </span>
                <span className="font-medium">{money(w.filled)}</span>
              </li>
            ))}
          </ul>
        )}

        {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      </div>
    </div>
  );
}

function S({ k, v, accent }: { k: string; v: string; accent?: boolean }) {
  return (
    <div>
      <dd className={`text-2xl font-semibold tabular ${accent ? "text-brand-ink" : ""}`}>{v}</dd>
      <dt className="text-sm text-muted">{k}</dt>
    </div>
  );
}
