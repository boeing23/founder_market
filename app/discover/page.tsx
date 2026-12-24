import Link from "next/link";
import { filterCards, listRoundCards } from "@/lib/rounds";
import { FEED_FILTERS, SECTORS, sectorLabel } from "@/lib/constants";
import { RoundCard } from "@/components/RoundCard";

export const dynamic = "force-dynamic";

type SP = Promise<{ sector?: string; sub?: string; filter?: string; q?: string }>;

export default async function Discover({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const cards = filterCards(await listRoundCards(), sp);
  const filterLabel = FEED_FILTERS.find((f) => f.slug === sp.filter)?.label;
  const title = [filterLabel, sp.sub ?? (sp.sector ? sectorLabel(sp.sector) : null)].filter(Boolean).join(" in ") || "All rounds";

  const link = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    const merged = { ...sp, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) next.set(k, v);
    const s = next.toString();
    return `/discover${s ? `?${s}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 md:px-6">
      <p className="text-sm text-muted">
        <Link href="/discover" className="hover:underline">
          Discover
        </Link>
        {sp.sector && (
          <>
            {" "}
            ›{" "}
            <Link href={`/discover?sector=${sp.sector}`} className="hover:underline">
              {sectorLabel(sp.sector)}
            </Link>
          </>
        )}
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">{sp.q ? `Results for "${sp.q}"` : title}</h1>

      <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
        <Chip href={link({ filter: undefined })} active={!sp.filter}>
          All
        </Chip>
        {FEED_FILTERS.map((f) => (
          <Chip key={f.slug} href={link({ filter: f.slug })} active={sp.filter === f.slug}>
            {f.label}
          </Chip>
        ))}
      </div>
      <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1">
        <Chip href={link({ sector: undefined, sub: undefined })} active={!sp.sector} subtle>
          All sectors
        </Chip>
        {SECTORS.map((s) => (
          <Chip key={s.slug} href={link({ sector: s.slug, sub: undefined })} active={sp.sector === s.slug} subtle>
            {s.label}
          </Chip>
        ))}
      </div>

      <p className="mt-6 text-sm text-muted">
        {cards.length} {cards.length === 1 ? "round" : "rounds"}
      </p>

      {cards.length ? (
        <div className="mt-4 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <RoundCard key={c.id} card={c} />
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-line p-12 text-center">
          <p className="text-lg font-medium">No rounds match yet.</p>
          <p className="mt-1 text-muted">Try another filter, or be the first to list in this space.</p>
          <Link href="/founder/new" className="btn-primary mt-5">
            List your round
          </Link>
        </div>
      )}
    </div>
  );
}

function Chip({ href, active, subtle, children }: { href: string; active: boolean; subtle?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition ${
        active ? "border-ink bg-ink text-white" : subtle ? "border-transparent bg-soft hover:border-line" : "border-line hover:border-ink"
      }`}
    >
      {children}
    </Link>
  );
}
