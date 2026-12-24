import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getBook, getRoundDetail, isSF } from "@/lib/rounds";
import { currentUser } from "@/lib/session";
import { ENTITY_TYPES, sectorLabel, stageLabel } from "@/lib/constants";
import { metricValue, money } from "@/lib/format";
import { Avatar, Badge, Cover, VerifiedIcon } from "@/components/ui";
import { Bookmark } from "@/components/Bookmark";
import { FundingPanel } from "@/components/round/FundingPanel";
import { OrderBook } from "@/components/round/OrderBook";
import { QA } from "@/components/round/QA";
import { Tabs } from "@/components/round/Tabs";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const r = await getRoundDetail((await params).id);
  return { title: r ? `${r.startup.name} · Founder Market` : "Round not found" };
}

export default async function RoundPage({ params }: { params: Params }) {
  const { id } = await params;
  const [round, user] = await Promise.all([getRoundDetail(id), currentUser()]);
  if (!round) notFound();
  const isOwner = user?.id === round.startup.founderId;
  if (round.status === "DRAFT" && !isOwner) notFound();

  const book = (await getBook(id, user ? { id: user.id, role: user.role } : null))!;
  const s = round.startup;

  return (
    <div className="mx-auto max-w-[1400px] px-4 md:px-6">
      {round.status === "DRAFT" && (
        <div className="mt-6 rounded-lg border border-warn/30 bg-warn/10 px-4 py-3 text-sm text-warn">
          Draft preview. Only you can see this page.{" "}
          <Link href={`/founder/rounds/${id}`} className="font-semibold underline">
            Publish it
          </Link>{" "}
          to start taking bids.
        </div>
      )}

      <header className="py-8 text-center md:py-10">
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">{s.name}</h1>
        <p className="mx-auto mt-3 max-w-2xl text-lg text-muted">{s.oneLiner}</p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1.7fr_1fr] lg:gap-12">
        <div>
          <div className="relative">
            <Cover seed={s.id} sector={s.sector} name={s.name} src={s.coverUrl} size="lg" className="aspect-[16/9] rounded-sm" />
            {s.demoVideoUrl && (
              <a
                href={s.demoVideoUrl}
                target="_blank"
                rel="noreferrer"
                className="absolute inset-0 grid place-items-center"
                aria-label="Watch demo video"
              >
                <span className="grid h-16 w-16 place-items-center rounded-full bg-white/90 shadow-lg transition hover:scale-105">
                  <svg viewBox="0 0 20 20" className="ml-1 h-7 w-7" fill="currentColor" aria-hidden>
                    <path d="M6 4l10 6-10 6V4z" />
                  </svg>
                </span>
              </a>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Link href={`/discover?sector=${s.sector}`}>
              <Badge>{sectorLabel(s.sector)}</Badge>
            </Link>
            {s.subsector && <Badge>{s.subsector}</Badge>}
            <Badge>{stageLabel(s.stage)}</Badge>
            <Badge tone={isSF(s.location) ? "brand" : "neutral"}>
              {isSF(s.location) ? "SF-based · " : ""}
              {s.location}
            </Badge>
            {s.accelerator && <Badge tone="dark">{s.accelerator}</Badge>}
            <span className="ml-auto">
              <Bookmark id={id} />
            </span>
          </div>
        </div>

        <aside className="lg:sticky lg:top-[128px] lg:self-start">
          <FundingPanel roundId={id} initial={book} />
        </aside>
      </div>

      <div className="mt-12">
        <Tabs
          tabs={[
            { id: "pitch", label: "Pitch", content: <Pitch s={s} /> },
            { id: "team", label: "Team", count: s.team.length, content: <Team team={s.team} /> },
            { id: "traction", label: "Traction", count: s.metrics.length, content: <Traction metrics={s.metrics} /> },
            { id: "deal", label: "The deal", content: <Deal round={round} s={s} /> },
            {
              id: "book",
              label: "Order book",
              count: book.bids.length,
              content: (
                <div className="mx-auto max-w-4xl">
                  <OrderBook roundId={id} initial={book} />
                </div>
              ),
            },
            {
              id: "qa",
              label: "Q&A",
              count: book.questions.length,
              content: (
                <div className="mx-auto max-w-3xl">
                  <QA roundId={id} initial={book} />
                </div>
              ),
            },
          ]}
        />
      </div>
    </div>
  );
}

type Detail = NonNullable<Awaited<ReturnType<typeof getRoundDetail>>>;
type StartupDetail = Detail["startup"];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-2 border-b border-line py-6 md:grid-cols-[220px_1fr] md:gap-8">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">{title}</h3>
      <div className="text-[17px] leading-relaxed">{children}</div>
    </section>
  );
}

function Pitch({ s }: { s: StartupDetail }) {
  return (
    <div className="mx-auto max-w-4xl">
      <Section title="Problem">
        {s.problem}
        <p className="mt-2 text-base text-muted">For: {s.targetCustomer}</p>
      </Section>
      <Section title="Market">{s.marketSize}</Section>
      <Section title="Why now">{s.whyNow}</Section>
      <Section title="Solution">{s.solution}</Section>
      <Section title="Insight">{s.insight}</Section>
      <Section title="Competition">{s.competitors}</Section>
      {s.businessModel && <Section title="Business model">{s.businessModel}</Section>}
      {(s.liveUrl || s.deckUrl || s.demoVideoUrl) && (
        <Section title="Links">
          <div className="flex flex-wrap gap-3 text-base">
            {s.demoVideoUrl && <ExtLink href={s.demoVideoUrl}>Demo video</ExtLink>}
            {s.liveUrl && <ExtLink href={s.liveUrl}>Live product</ExtLink>}
            {s.deckUrl && <ExtLink href={s.deckUrl}>Pitch deck</ExtLink>}
          </div>
        </Section>
      )}
    </div>
  );
}

function ExtLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="btn-outline px-3 py-1.5 text-sm">
      {children} ↗
    </a>
  );
}

function Team({ team }: { team: StartupDetail["team"] }) {
  return (
    <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-2">
      {team.map((m) => (
        <article key={m.id} className="rounded-xl border border-line p-6">
          <div className="flex gap-4">
            <Avatar name={m.name} src={m.photoUrl} size={64} />
            <div>
              <h3 className="text-xl font-semibold">{m.name}</h3>
              <p className="text-muted">{m.title}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {m.isTechnical && <Badge tone="brand">Technical</Badge>}
                <Badge tone={m.fullTime ? "neutral" : "warn"}>{m.fullTime ? "Full-time" : "Part-time"}</Badge>
                {m.yearsTogether != null && m.yearsTogether > 0 && <Badge>{m.yearsTogether}y with cofounders</Badge>}
                {m.equityPct != null && <Badge>{m.equityPct}% equity</Badge>}
              </div>
            </div>
          </div>
          <p className="mt-4 font-medium">{m.headline}</p>
          <p className="mt-1 text-muted">{m.background}</p>
          {m.whyMe && (
            <p className="mt-3 border-l-2 border-brand pl-3 italic">
              <span className="not-italic font-semibold">Why me: </span>
              {m.whyMe}
            </p>
          )}
          {m.priorStartups && <p className="mt-3 text-sm">Previously founded: {m.priorStartups}</p>}
          <div className="mt-4 flex gap-4 text-sm">
            {m.linkedinUrl && (
              <a href={m.linkedinUrl} target="_blank" rel="noreferrer" className="text-brand-ink hover:underline">
                LinkedIn ↗
              </a>
            )}
            {m.githubUrl && (
              <a href={m.githubUrl} target="_blank" rel="noreferrer" className="text-brand-ink hover:underline">
                GitHub ↗
              </a>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

function Traction({ metrics }: { metrics: StartupDetail["metrics"] }) {
  if (!metrics.length) return <p className="text-center text-muted">No traction metrics shared yet.</p>;
  return (
    <div className="mx-auto max-w-4xl">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((m) => (
          <div key={m.id} className="rounded-xl border border-line p-5">
            <p className="text-3xl font-bold tabular">
              {metricValue(m.value, m.unit)}
              {m.unit && m.unit !== "$" && m.unit !== "%" && <span className="ml-1 text-base font-normal text-muted">{m.unit}</span>}
            </p>
            <p className="mt-1 text-muted">{m.label}</p>
            <p className="mt-3 flex items-center gap-1.5 text-xs">
              {m.source === "VERIFIED" ? (
                <>
                  <VerifiedIcon className="h-3.5 w-3.5" /> <span className="text-brand-ink">Verified</span>
                </>
              ) : (
                <span className="text-muted">Self-reported</span>
              )}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Deal({ round, s }: { round: Detail; s: StartupDetail }) {
  const rows: [string, React.ReactNode][] = [
    ["Instrument", "Post-money SAFE"],
    ["Target raise", money(round.targetAmount)],
    ["Minimum check", money(round.minCheck)],
    ["Floor valuation cap", money(round.floorCap)],
    ["Use of funds", round.useOfFunds],
    ["Runway", `${round.runwayMonths} months`],
    ["This round gets us to", round.milestone],
    ["Raised before", round.priorFunding ? `${money(round.priorFunding)}${round.priorInvestors ? ` from ${round.priorInvestors}` : ""}` : "Nothing yet"],
    ["Committed outside Founder Market", round.committedOffPlatform ? money(round.committedOffPlatform) : "None"],
    ["Entity", ENTITY_TYPES.find((e) => e.value === s.entityType)?.label ?? s.entityType],
    ["IP assigned to company", s.ipAssigned ? "Yes" : "Not yet"],
    ["Option pool", round.optionPoolPct != null ? `${round.optionPoolPct}%` : "Not set"],
  ];
  return (
    <div className="mx-auto max-w-3xl">
      <dl className="divide-y divide-line rounded-xl border border-line">
        {rows.map(([k, v]) => (
          <div key={k} className="grid gap-1 px-5 py-4 sm:grid-cols-[240px_1fr]">
            <dt className="text-muted">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm text-muted">
        How winners are picked: when the round closes, bids are ranked by valuation cap. The highest caps fill the target, and every winner invests
        at the same cap: the lowest cap that made it in. The founder can decline any investor.
      </p>
    </div>
  );
}
