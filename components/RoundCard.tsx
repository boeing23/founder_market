import Link from "next/link";
import type { RoundCard as Card } from "@/lib/rounds";
import { metricValue, money, timeLeft } from "@/lib/format";
import { Avatar, Clock, Cover, ProgressBar, VerifiedIcon } from "./ui";
import { Bookmark } from "./Bookmark";

export function statusLine(c: Pick<Card, "status" | "closesAt" | "pctSubscribed" | "raised" | "impliedCap">) {
  if (c.status === "FINALIZED") return `Raised ${money(c.raised)} at ${money(c.impliedCap)} cap`;
  if (c.status === "CLOSED") return `Closed • ${c.pctSubscribed}% subscribed`;
  return `${timeLeft(c.closesAt).text} • ${c.pctSubscribed}% subscribed`;
}

export function RoundCard({ card }: { card: Card }) {
  const s = card.startup;
  return (
    <Link href={`/rounds/${card.id}`} className="group block">
      <div className="overflow-hidden rounded-sm">
        <Cover seed={s.id} sector={s.sector} name={s.name} src={s.coverUrl} className="aspect-[16/10] transition duration-300 group-hover:scale-[1.02]" />
      </div>
      <ProgressBar pct={card.status === "FINALIZED" ? 100 : card.pctSubscribed} />
      <div className="mt-3 flex gap-3">
        <Avatar name={card.founderName} src={card.founderAvatar} size={40} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <h3 className="line-clamp-2 flex-1 text-[17px] font-semibold leading-snug group-hover:underline">
              {s.name} – {s.oneLiner}
            </h3>
            <Bookmark id={card.id} />
          </div>
          <p className="mt-0.5 text-sm text-muted">
            {card.founderName} · {s.location}
          </p>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-ink/80">
            <Clock className="h-4 w-4 text-muted" />
            <span className="tabular">{statusLine(card)}</span>
          </p>
          {card.status !== "FINALIZED" && (
            <p className="mt-1 text-sm text-muted tabular">
              {card.bidderCount} {card.bidderCount === 1 ? "bidder" : "bidders"} · implied cap{" "}
              <span className="font-medium text-ink">{money(card.impliedCap)}</span>
            </p>
          )}
          {card.pinnedMetric && (
            <p className="mt-1 flex items-center gap-1 text-sm text-muted">
              {card.pinnedMetric.source === "VERIFIED" && <VerifiedIcon className="h-3.5 w-3.5" />}
              <span className="font-medium text-ink tabular">{metricValue(card.pinnedMetric.value, card.pinnedMetric.unit)}</span>{" "}
              {card.pinnedMetric.label}
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}

export function RoundRow({ card }: { card: Card }) {
  const s = card.startup;
  return (
    <Link href={`/rounds/${card.id}`} className="group flex gap-4">
      <Cover seed={s.id} sector={s.sector} name="" src={s.coverUrl} className="h-[84px] w-[134px] shrink-0 rounded-sm" />
      <div className="min-w-0">
        <h4 className="line-clamp-2 font-semibold leading-snug group-hover:underline">
          {s.name} – {s.oneLiner}
        </h4>
        <p className="mt-1 text-sm font-medium text-brand-ink tabular">{card.status === "FINALIZED" ? "Funded" : `${card.pctSubscribed}% subscribed`}</p>
        <p className="text-sm text-muted">By {card.founderName}</p>
      </div>
    </Link>
  );
}
