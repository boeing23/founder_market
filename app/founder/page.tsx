import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { clear } from "@/lib/clearing";
import { effectiveStatus } from "@/lib/round-state";
import { money, timeLeft } from "@/lib/format";
import { Badge, Cover, ProgressBar } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "My rounds · Founder Market" };

const TONE = { DRAFT: "warn", OPEN: "brand", CLOSED: "dark", FINALIZED: "neutral" } as const;

export default async function FounderDashboard() {
  const user = await requireRole("FOUNDER");
  const startups = await prisma.startup.findMany({
    where: { founderId: user.id },
    include: { rounds: { include: { bids: { where: { status: "ACTIVE" } }, allocations: true, questions: { where: { answer: null } } } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 md:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My rounds</h1>
          <p className="mt-1 text-muted">Watch demand, answer investors, and close when you&apos;re ready.</p>
        </div>
        <Link href="/founder/new" className="btn-primary">
          + List a new round
        </Link>
      </div>

      {startups.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-line p-12 text-center">
          <p className="text-xl font-semibold">You haven&apos;t listed a round yet</p>
          <p className="mx-auto mt-2 max-w-md text-muted">
            Build your profile (team, problem, traction), set your terms, and investors can start bidding the same day.
          </p>
          <Link href="/founder/new" className="btn-primary mt-6">
            Build my profile
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {startups.flatMap((s) =>
            s.rounds.map((r) => {
              const status = effectiveStatus(r);
              const live = clear(r.bids, r.targetAmount, r.minCheck);
              const raised = r.allocations.reduce((a, x) => a + x.amount, 0);
              return (
                <Link
                  key={r.id}
                  href={`/founder/rounds/${r.id}`}
                  className="flex flex-col gap-5 rounded-2xl border border-line p-4 transition hover:border-ink sm:flex-row sm:items-center"
                >
                  <Cover seed={s.id} sector={s.sector} name={s.name} src={s.coverUrl} size="sm" className="aspect-[16/10] w-full shrink-0 rounded-lg sm:w-48" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-semibold">{s.name}</h2>
                      <Badge tone={TONE[status]}>{status === "FINALIZED" ? "Funded" : status.charAt(0) + status.slice(1).toLowerCase()}</Badge>
                      {r.questions.length > 0 && <Badge tone="warn">{r.questions.length} unanswered</Badge>}
                    </div>
                    <p className="mt-0.5 truncate text-muted">{s.oneLiner}</p>
                    <ProgressBar pct={status === "FINALIZED" ? 100 : live.pctSubscribed} className="mt-3 rounded-full" />
                    <p className="mt-2 text-sm tabular">
                      {status === "FINALIZED"
                        ? `Raised ${money(raised)} at ${money(r.clearingCap)} cap`
                        : status === "DRAFT"
                          ? "Not published yet"
                          : `${money(live.totalBid)} bid of ${money(r.targetAmount)} · ${live.pctSubscribed}% · ${live.bidderCount} bidders · implied cap ${money(live.clearingCap)} · ${timeLeft(r.closesAt).text}`}
                    </p>
                  </div>
                  <span className="hidden text-sm font-medium sm:block">Manage →</span>
                </Link>
              );
            }),
          )}
        </div>
      )}
    </div>
  );
}
