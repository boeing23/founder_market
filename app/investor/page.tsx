import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { clear } from "@/lib/clearing";
import { effectiveStatus } from "@/lib/round-state";
import { money, timeLeft } from "@/lib/format";
import { Badge, Cover } from "@/components/ui";
import { InvestorProfileForm } from "@/components/InvestorProfileForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "My bids · Founder Market" };

export default async function InvestorDashboard() {
  const session = await requireRole("INVESTOR");
  const [user, bids, allocations] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: session.id } }),
    prisma.bid.findMany({
      where: { investorId: session.id, status: { in: ["ACTIVE", "VETOED", "LOST"] } },
      include: { round: { include: { startup: true, bids: { where: { status: "ACTIVE" } } } } },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.allocation.findMany({ where: { investorId: session.id }, include: { round: { include: { startup: true } } }, orderBy: { createdAt: "desc" } }),
  ]);

  const rows = bids.map((b) => {
    const status = effectiveStatus(b.round);
    let state: { label: string; tone: "brand" | "warn" | "neutral" | "danger" } = { label: "Not filled", tone: "neutral" };
    let implied: number | null = null;
    if (b.status === "VETOED") state = { label: "Declined by founder", tone: "danger" };
    else if (b.status === "ACTIVE") {
      const r = clear(b.round.bids, b.round.targetAmount, b.round.minCheck);
      implied = r.clearingCap;
      const me = r.winners.find((w) => w.bidId === b.id);
      state = me ? (me.partial ? { label: `Partial · ${money(me.filled)}`, tone: "warn" } : { label: "In the round", tone: "brand" }) : { label: "Outbid", tone: "warn" };
    }
    return { b, status, state, implied };
  });

  const deployed = allocations.reduce((s, a) => s + a.amount, 0);
  const activeExposure = rows.filter((r) => r.b.status === "ACTIVE").reduce((s, r) => s + r.b.amount, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My bids &amp; portfolio</h1>
          <p className="mt-1 text-muted">{user.firm ?? "Angel"} · {user.name}</p>
        </div>
        <Link href="/discover?filter=hot" className="btn-primary">
          Find rounds
        </Link>
      </div>

      <dl className="mt-8 grid grid-cols-3 divide-x divide-line rounded-xl border border-line text-center">
        <Stat k="Active bids" v={String(rows.filter((r) => r.b.status === "ACTIVE").length)} />
        <Stat k="$ on the book" v={money(activeExposure)} />
        <Stat k="Invested" v={money(deployed)} />
      </dl>

      <div className="mt-12 grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-12">
          <section>
            <h2 className="mb-4 text-xl font-semibold">Bids</h2>
            {rows.length === 0 ? (
              <p className="text-muted">
                No bids yet.{" "}
                <Link href="/discover" className="underline">
                  Browse open rounds
                </Link>
              </p>
            ) : (
              <ul className="divide-y divide-line rounded-xl border border-line">
                {rows.map(({ b, status, state, implied }) => (
                  <li key={b.id}>
                    <Link href={`/rounds/${b.roundId}`} className="flex items-center gap-4 p-4 hover:bg-soft">
                      <Cover seed={b.round.startup.id} sector={b.round.startup.sector} name="" src={b.round.startup.coverUrl} className="h-14 w-20 shrink-0 rounded" />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{b.round.startup.name}</p>
                        <p className="text-sm text-muted tabular">
                          {money(b.amount)} @ {money(b.cap)} cap
                          {implied != null && ` · round clearing at ${money(implied)}`}
                        </p>
                        <p className="text-xs text-muted">{status === "OPEN" ? timeLeft(b.round.closesAt).text : status === "CLOSED" ? "Bidding closed" : "Finalized"}</p>
                      </div>
                      <Badge tone={state.tone}>{state.label}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold">Portfolio</h2>
            {allocations.length === 0 ? (
              <p className="text-muted">Rounds you win show up here after the founder finalizes.</p>
            ) : (
              <ul className="divide-y divide-line rounded-xl border border-line">
                {allocations.map((a) => (
                  <li key={a.id}>
                    <Link href={`/rounds/${a.roundId}`} className="flex items-center gap-4 p-4 hover:bg-soft">
                      <Cover seed={a.round.startup.id} sector={a.round.startup.sector} name="" src={a.round.startup.coverUrl} className="h-14 w-20 shrink-0 rounded" />
                      <div className="flex-1">
                        <p className="font-medium">{a.round.startup.name}</p>
                        <p className="text-sm text-muted">Post-money SAFE · {money(a.clearingCap)} cap</p>
                      </div>
                      <p className="text-lg font-semibold tabular">{money(a.amount)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section>
          <h2 className="mb-1 text-xl font-semibold">Investor profile</h2>
          <p className="mb-5 text-sm text-muted">Founders see this when deciding whether to include you in their round.</p>
          <InvestorProfileForm
            initial={{
              name: user.name,
              firm: user.firm ?? "",
              headline: user.headline ?? "",
              location: user.location ?? "",
              linkedinUrl: user.linkedinUrl ?? "",
              checkMin: user.checkMin?.toString() ?? "",
              checkMax: user.checkMax?.toString() ?? "",
              sectors: user.sectors ?? "",
              thesis: user.thesis ?? "",
            }}
          />
        </section>
      </div>
    </div>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="px-3 py-5">
      <dt className="text-xs text-muted md:text-sm">{k}</dt>
      <dd className="mt-1 text-2xl font-bold tabular">{v}</dd>
    </div>
  );
}
