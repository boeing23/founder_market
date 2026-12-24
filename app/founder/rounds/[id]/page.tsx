import Link from "next/link";
import { notFound } from "next/navigation";
import { getBook, getRoundDetail } from "@/lib/rounds";
import { requireRole } from "@/lib/session";
import { ManageRound } from "@/components/founder/ManageRound";
import { OrderBook } from "@/components/round/OrderBook";
import { QA } from "@/components/round/QA";

export const dynamic = "force-dynamic";

export default async function ManageRoundPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireRole("FOUNDER", `/founder/rounds/${id}`);
  const round = await getRoundDetail(id);
  if (!round || round.startup.founderId !== user.id) notFound();
  const book = (await getBook(id, { id: user.id, role: user.role }))!;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <p className="text-sm text-muted">
        <Link href="/founder" className="hover:underline">
          My rounds
        </Link>{" "}
        › {round.startup.name}
      </p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">{round.startup.name}</h1>
        <Link href={`/rounds/${id}`} className="text-sm font-medium text-brand-ink hover:underline">
          View public page →
        </Link>
      </div>

      <div className="mt-8">
        <ManageRound roundId={id} initial={book} />
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="mb-1 text-xl font-semibold">Bids</h2>
          <p className="mb-5 text-sm text-muted">You see every investor, including anonymous ones. Declining an investor moves the next bid up.</p>
          <OrderBook roundId={id} initial={book} manage />
        </section>
        <section>
          <h2 className="mb-1 text-xl font-semibold">Investor Q&amp;A</h2>
          <p className="mb-5 text-sm text-muted">Answer once, publicly. Every bidder sees it.</p>
          <QA roundId={id} initial={book} />
        </section>
      </div>
    </div>
  );
}
