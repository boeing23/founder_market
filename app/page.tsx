import Link from "next/link";
import { listRoundCards, filterCards } from "@/lib/rounds";
import { money, timeLeft } from "@/lib/format";
import { sectorLabel } from "@/lib/constants";
import { RoundCard, RoundRow } from "@/components/RoundCard";
import { Avatar, Cover, ProgressBar } from "@/components/ui";
import { Bookmark } from "@/components/Bookmark";

export const dynamic = "force-dynamic";

export default async function Home() {
  const cards = await listRoundCards();
  const open = cards.filter((c) => c.status === "OPEN");
  const hot = filterCards(cards, { filter: "hot" });
  const featured = hot[0];
  const recommended = hot.slice(1, 4);
  const closing = filterCards(cards, { filter: "closing" }).slice(0, 3);
  const fresh = filterCards(cards, { filter: "new" }).slice(0, 3);
  const funded = filterCards(cards, { filter: "funded" }).slice(0, 3);
  const totalBid = open.reduce((s, c) => s + c.totalBid, 0);
  const raised = cards.reduce((s, c) => s + (c.raised ?? 0), 0);

  return (
    <>
      <section className="border-b border-line bg-soft">
        <div className="mx-auto grid max-w-[1400px] gap-6 px-4 py-10 md:grid-cols-[1.3fr_1fr] md:items-end md:px-6 md:py-14">
          <div>
            <h1 className="max-w-2xl text-4xl font-bold leading-[1.05] tracking-tight md:text-6xl">
              Stop chasing warm intros. <span className="text-brand">Let VCs compete</span> for your round.
            </h1>
            <p className="mt-4 max-w-xl text-lg text-muted">
              SF founders post their first round. Investors bid in the open with a check size and a valuation cap. Everyone in the round gets the
              same deal.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/signup?role=FOUNDER" className="btn-primary">
                List your round
              </Link>
              <Link href="/discover?filter=hot" className="btn-outline">
                Browse open rounds
              </Link>
            </div>
          </div>
          <dl className="grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-white text-center">
            {[
              { k: "Rounds open", v: String(open.length) },
              { k: "Bid in open rounds", v: money(totalBid) },
              { k: "Raised on Founder Market", v: money(raised) },
            ].map((s) => (
              <div key={s.k} className="px-3 py-5">
                <dt className="text-xs text-muted md:text-sm">{s.k}</dt>
                <dd className="mt-1 text-2xl font-bold tabular md:text-3xl">{s.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {featured && (
        <section className="mx-auto grid max-w-[1400px] gap-10 px-4 py-12 md:grid-cols-[1.6fr_1fr] md:px-6">
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-muted">Featured round</p>
            <Link href={`/rounds/${featured.id}`} className="group block">
              <Cover seed={featured.startup.id} sector={featured.startup.sector} name={featured.startup.name} src={featured.startup.coverUrl} size="lg" className="aspect-[16/9] rounded-sm" />
              <ProgressBar pct={featured.pctSubscribed} className="h-2" />
              <div className="mt-4 flex gap-4">
                <Avatar name={featured.founderName} src={featured.founderAvatar} size={48} />
                <div className="flex-1">
                  <div className="flex items-start gap-2">
                    <h2 className="flex-1 text-2xl font-semibold leading-tight group-hover:underline">
                      {featured.startup.name}: {featured.startup.oneLiner}
                    </h2>
                    <Bookmark id={featured.id} />
                  </div>
                  <p className="mt-1 text-muted">
                    By {featured.founderName} · {sectorLabel(featured.startup.sector)} · {featured.startup.location}
                  </p>
                  <p className="mt-2 text-sm tabular">
                    <span className="font-semibold text-brand-ink">{featured.pctSubscribed}% subscribed</span> · {featured.bidderCount} bidders · implied cap{" "}
                    {money(featured.impliedCap)} · {timeLeft(featured.closesAt).text}
                  </p>
                </div>
              </div>
            </Link>
          </div>
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-muted">Recommended for you</p>
            <div className="space-y-6">
              {recommended.map((c) => (
                <RoundRow key={c.id} card={c} />
              ))}
            </div>
            <Link href="/discover?filter=hot" className="mt-6 inline-block text-sm font-medium text-brand-ink hover:underline">
              View more hot rounds →
            </Link>
          </div>
        </section>
      )}

      <Shelf title="Closing soon" href="/discover?filter=closing" cards={closing} />
      <Shelf title="Just launched" href="/discover?filter=new" cards={fresh} />

      <section className="mx-auto my-12 max-w-[1400px] px-4 md:px-6">
        <div className="grid gap-6 rounded-2xl bg-ink p-8 text-white md:grid-cols-3 md:p-12">
          {[
            ["1. Post your round", "Profile, team, traction, and terms: target raise, minimum check, and the lowest cap you'll accept."],
            ["2. VCs bid in the open", "Every bid is a check size plus a valuation cap. You watch demand and your implied cap rise live."],
            ["3. Close at one fair price", "Highest caps fill the round. Everyone gets the same cap, and you can decline any investor."],
          ].map(([t, d]) => (
            <div key={t}>
              <h3 className="text-xl font-semibold">{t}</h3>
              <p className="mt-2 text-white/70">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <Shelf title="Recently funded" href="/discover?filter=funded" cards={funded} />
    </>
  );
}

function Shelf({ title, href, cards }: { title: string; href: string; cards: Awaited<ReturnType<typeof listRoundCards>> }) {
  if (!cards.length) return null;
  return (
    <section className="mx-auto max-w-[1400px] px-4 py-8 md:px-6">
      <div className="mb-5 flex items-baseline justify-between">
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        <Link href={href} className="text-sm font-medium text-brand-ink hover:underline">
          View all →
        </Link>
      </div>
      <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <RoundCard key={c.id} card={c} />
        ))}
      </div>
    </section>
  );
}
