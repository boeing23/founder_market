"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FEED_FILTERS, SECTORS, type Role, type RoundStatus } from "@/lib/constants";
import { money, timeLeft } from "@/lib/format";
import { logoutAction } from "@/app/actions/auth";
import { Avatar, Clock, Cover, Logo, ProgressBar, VerifiedIcon } from "./ui";

export type Featured = {
  id: string;
  startupId: string;
  name: string;
  oneLiner: string;
  sector: string;
  founderName: string;
  founderAvatar: string | null;
  coverUrl: string | null;
  status: RoundStatus;
  closesAt: string | null;
  pctSubscribed: number;
  raised: number | null;
  impliedCap: number | null;
};

export function HeaderClient({ user, featured }: { user: { name: string; role: Role; avatarUrl: string | null } | null; featured: Record<string, Featured | null> }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [open, setOpen] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setOpen(null);
    setMenu(false);
  }, [pathname, params]);

  const hover = (slug: string | null) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(slug), slug ? 120 : 180);
  };

  const activeSector = pathname.startsWith("/discover") ? params.get("sector") : null;
  const sector = SECTORS.find((s) => s.slug === open);
  const feat = open ? featured[open] : null;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-4 py-3 md:gap-8 md:px-6">
        <Link href="/" className="shrink-0" aria-label="Founder Market home">
          <Logo />
        </Link>

        <form
          role="search"
          className="hidden flex-1 md:block"
          onSubmit={(e) => {
            e.preventDefault();
            router.push(`/discover${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
          }}
        >
          <label className="mx-auto flex max-w-2xl items-center gap-3 rounded-xl border border-line px-4 py-2.5 shadow-sm transition focus-within:border-ink">
            <svg viewBox="0 0 20 20" className="h-5 w-5 text-ink/70" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <circle cx="9" cy="9" r="6" />
              <path d="M13.5 13.5L17 17" strokeLinecap="round" />
            </svg>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search startups, founders, and sectors"
              className="w-full bg-transparent text-[15px] outline-none placeholder:text-muted"
              aria-label="Search"
            />
          </label>
        </form>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          {user ? (
            <>
              {user.role === "FOUNDER" ? (
                <Link href="/founder/new" className="btn-outline hidden sm:inline-flex">
                  List your round
                </Link>
              ) : (
                <Link href="/discover?filter=hot" className="btn-outline hidden sm:inline-flex">
                  Find rounds
                </Link>
              )}
              <div className="relative">
                <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-full p-1 hover:bg-soft" aria-haspopup="menu" aria-expanded={menu}>
                  <Avatar name={user.name} src={user.avatarUrl} size={34} />
                </button>
                {menu && (
                  <div role="menu" className="absolute right-0 mt-2 w-56 rounded-xl border border-line bg-white p-1.5 shadow-lg">
                    <div className="px-3 py-2">
                      <p className="font-medium">{user.name}</p>
                      <p className="text-xs text-muted">{user.role === "FOUNDER" ? "Founder" : "Investor"}</p>
                    </div>
                    <Link href={user.role === "FOUNDER" ? "/founder" : "/investor"} className="block rounded-lg px-3 py-2 text-sm hover:bg-soft">
                      {user.role === "FOUNDER" ? "My rounds" : "My bids & portfolio"}
                    </Link>
                    {user.role === "FOUNDER" && (
                      <Link href="/founder/new" className="block rounded-lg px-3 py-2 text-sm hover:bg-soft">
                        List a new round
                      </Link>
                    )}
                    <form action={logoutAction}>
                      <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-soft">Log out</button>
                    </form>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/signup?role=FOUNDER" className="btn-outline hidden sm:inline-flex">
                For founders
              </Link>
              <Link href="/login" className="btn px-3 hover:underline">
                Log in
              </Link>
            </>
          )}
        </div>
      </div>

      <nav onMouseLeave={() => hover(null)} className="relative">
        <ul className="no-scrollbar mx-auto flex max-w-[1400px] items-center gap-5 overflow-x-auto px-4 pb-3 text-[15px] md:justify-center md:gap-7 md:px-6">
          {SECTORS.map((s) => (
            <li key={s.slug} onMouseEnter={() => hover(s.slug)} className="shrink-0">
              <Link
                href={`/discover?sector=${s.slug}`}
                className={`underline-offset-[6px] hover:underline ${open === s.slug || activeSector === s.slug ? "underline" : ""}`}
              >
                {s.label}
              </Link>
            </li>
          ))}
          <li className="shrink-0 border-l border-line pl-5 md:pl-7" onMouseEnter={() => hover(null)}>
            <Link href="/discover" className="underline-offset-[6px] hover:underline">
              Discover
            </Link>
          </li>
        </ul>

        {sector && (
          <div
            onMouseEnter={() => hover(sector.slug)}
            className="absolute inset-x-0 top-full hidden border-t border-line bg-white shadow-[0_12px_24px_-12px_rgba(0,0,0,0.18)] md:block"
          >
            <div className="mx-auto grid max-w-[1400px] grid-cols-[1.4fr_1fr_1.1fr] px-6 py-8">
              <div className="pr-8">
                <Link href={`/discover?sector=${sector.slug}`} className="inline-flex items-center gap-2 text-2xl font-medium hover:underline">
                  {sector.label} <span aria-hidden>›</span>
                </Link>
                <div className="mt-6 grid grid-cols-3 gap-4 text-lg">
                  {sector.subs.map((sub) => (
                    <Link key={sub} href={`/discover?sector=${sector.slug}&sub=${encodeURIComponent(sub)}`} className="hover:underline">
                      {sub}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="border-l border-line px-12">
                <p className="text-sm text-muted">Filter by</p>
                <ul className="mt-4 space-y-2.5 text-lg">
                  {FEED_FILTERS.map((f) => (
                    <li key={f.slug}>
                      <Link href={`/discover?sector=${sector.slug}&filter=${f.slug}`} className="hover:underline">
                        {f.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-l border-line pl-12">
                <p className="text-sm text-muted">Featured round</p>
                {feat ? (
                  <Link href={`/rounds/${feat.id}`} className="group mt-4 block">
                    <Cover seed={feat.startupId} sector={feat.sector} name={feat.name} src={feat.coverUrl} className="aspect-[16/9] rounded-sm" />
                    <ProgressBar pct={feat.status === "FINALIZED" ? 100 : feat.pctSubscribed} />
                    <div className="mt-3 flex gap-3">
                      <Avatar name={feat.founderName} src={feat.founderAvatar} size={40} />
                      <div>
                        <p className="flex items-center gap-1.5 font-semibold group-hover:underline">
                          <VerifiedIcon /> {feat.name}
                        </p>
                        <p className="text-sm text-muted">{feat.founderName}</p>
                        <p className="mt-1 flex items-center gap-1.5 text-sm tabular">
                          <Clock className="h-4 w-4 text-muted" />
                          {feat.status === "FINALIZED"
                            ? `Raised ${money(feat.raised)} at ${money(feat.impliedCap)} cap`
                            : `${timeLeft(feat.closesAt).text} • ${feat.pctSubscribed}% subscribed`}
                        </p>
                      </div>
                    </div>
                  </Link>
                ) : (
                  <p className="mt-4 text-muted">No rounds in {sector.label} yet. Be the first.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
