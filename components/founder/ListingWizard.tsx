"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { z } from "zod";
import { ENTITY_TYPES, METRIC_KINDS, SECTORS, STAGES } from "@/lib/constants";
import { money } from "@/lib/format";
import { companySchema, metricSchema, roundTermsSchema, teamMemberSchema, type ListingInput } from "@/lib/validators";
import { createListing } from "@/app/actions/founder";

type Member = {
  name: string; title: string; headline: string; background: string; whyMe: string; priorStartups: string; photoUrl: string;
  linkedinUrl: string; githubUrl: string; isTechnical: boolean; fullTime: boolean; yearsTogether: string; equityPct: string;
};
type MetricRow = { kind: string; label: string; value: string; unit: string; pinned: boolean };

const emptyMember = (name = ""): Member => ({
  name, title: "", headline: "", background: "", whyMe: "", priorStartups: "", photoUrl: "", linkedinUrl: "", githubUrl: "",
  isTechnical: false, fullTime: true, yearsTogether: "", equityPct: "",
});

const STEPS = [
  { id: "basics", title: "Basics", sub: "What is it and where" },
  { id: "pitch", title: "Problem & product", sub: "What VCs read first after the team" },
  { id: "team", title: "Team", sub: "The #1 thing pre-seed VCs judge" },
  { id: "traction", title: "Traction", sub: "Any evidence people want it" },
  { id: "deal", title: "The deal", sub: "Terms investors bid against" },
  { id: "review", title: "Review & publish", sub: "Go live" },
] as const;

const basicsSchema = companySchema.pick({ name: true, oneLiner: true, sector: true, subsector: true, location: true, stage: true });
const pitchSchema = companySchema
  .pick({ problem: true, targetCustomer: true, marketSize: true, whyNow: true, solution: true, insight: true, competitors: true, businessModel: true, demoVideoUrl: true, liveUrl: true, deckUrl: true, coverUrl: true })
  .refine((c) => c.demoVideoUrl || c.deckUrl || c.liveUrl, { message: "Add at least one: demo video, live link, or deck", path: ["demoVideoUrl"] });
const dealSchema = z.object({
  terms: roundTermsSchema,
  legal: companySchema.pick({ entityType: true, ipAssigned: true, accelerator: true }),
});

type Errors = Record<string, string>;
const toErrors = (e: z.ZodError, prefix = ""): Errors =>
  Object.fromEntries(e.issues.map((i) => [prefix + i.path.join("."), i.message]).reverse());

export function ListingWizard({ founderName }: { founderName: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const [company, setCompany] = useState({
    name: "", oneLiner: "", coverUrl: "", sector: "civic", subsector: "", location: "San Francisco", stage: "PROTOTYPE",
    problem: "", targetCustomer: "", marketSize: "", whyNow: "", solution: "", insight: "", competitors: "", businessModel: "",
    demoVideoUrl: "", liveUrl: "", deckUrl: "", entityType: "DELAWARE_C_CORP", ipAssigned: true, accelerator: "",
  });
  const [team, setTeam] = useState<Member[]>([emptyMember(founderName)]);
  const [metrics, setMetrics] = useState<MetricRow[]>([]);
  const [round, setRound] = useState({
    targetAmount: "500000", minCheck: "25000", floorCap: "6000000", useOfFunds: "", runwayMonths: "18", milestone: "",
    priorFunding: "0", priorInvestors: "", committedOffPlatform: "0", optionPoolPct: "", durationDays: "7",
  });

  const c = (k: keyof typeof company) => ({
    value: company[k] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setCompany((p) => ({ ...p, [k]: e.target.value })),
  });
  const r = (k: keyof typeof round) => ({
    value: round[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setRound((p) => ({ ...p, [k]: e.target.value })),
  });

  function validate(i: number): boolean {
    const id = STEPS[i]!.id;
    let res: Errors = {};
    if (id === "basics") {
      const p = basicsSchema.safeParse(company);
      if (!p.success) res = toErrors(p.error);
    } else if (id === "pitch") {
      const p = pitchSchema.safeParse(company);
      if (!p.success) res = toErrors(p.error);
    } else if (id === "team") {
      const p = z.array(teamMemberSchema).min(1).safeParse(team);
      if (!p.success) res = toErrors(p.error, "team.");
    } else if (id === "traction") {
      const p = z.array(metricSchema).safeParse(metrics);
      if (!p.success) res = toErrors(p.error, "metrics.");
    } else if (id === "deal") {
      const p = dealSchema.safeParse({ terms: round, legal: company });
      if (!p.success) res = toErrors(p.error);
    }
    setErrors(res);
    return Object.keys(res).length === 0;
  }

  const go = (to: number) => {
    if (to > step) {
      for (let i = step; i < to; i++) if (!validate(i)) return setStep(i);
    } else setErrors({});
    setStep(to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const strength = useMemo(() => {
    const checks: [boolean, string][] = [
      [team.every((m) => m.whyMe.trim().length > 0), "Say why each founder is right for this problem"],
      [team.some((m) => m.isTechnical), "Show a technical founder"],
      [team.every((m) => m.linkedinUrl.trim().length > 0), "Link every founder's LinkedIn"],
      [team.length < 2 || team.every((m) => m.yearsTogether.trim() !== ""), "Say how long cofounders have worked together"],
      [metrics.length > 0, "Add at least one traction metric"],
      [!!company.demoVideoUrl && !!company.deckUrl, "Add both a demo video and a deck"],
      [company.businessModel.trim().length > 0, "Explain how you make money"],
      [round.optionPoolPct.trim() !== "", "Set an option pool"],
      [company.ipAssigned && company.entityType === "DELAWARE_C_CORP", "Delaware C-Corp with IP assigned"],
    ];
    const done = checks.filter(([ok]) => ok).length;
    return { pct: Math.round((done / checks.length) * 100), todo: checks.filter(([ok]) => !ok).map(([, t]) => t) };
  }, [team, metrics, company, round.optionPoolPct]);

  const submit = (publish: boolean) => {
    for (let i = 0; i < STEPS.length - 1; i++) if (!validate(i)) return setStep(i);
    const { durationDays, ...terms } = round;
    const input: ListingInput = {
      company,
      team,
      metrics,
      round: { ...terms, durationDays },
      publish,
    } as unknown as ListingInput;
    setSubmitError(null);
    start(async () => {
      const res = await createListing(input);
      if (!res.ok) return setSubmitError(res.error);
      router.push(publish ? `/rounds/${res.data!.roundId}` : `/founder/rounds/${res.data!.roundId}`);
    });
  };

  const subs = SECTORS.find((s) => s.slug === company.sector)?.subs ?? [];
  const err = (k: string) => errors[k];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <h1 className="text-3xl font-bold tracking-tight">List your round</h1>
      <p className="mt-1 text-muted">Investors decide on team first, then market, insight, and traction. This form follows the same order they read in.</p>

      <div className="mt-8 grid gap-10 lg:grid-cols-[220px_1fr_260px]">
        <ol className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-1">
          {STEPS.map((s, i) => (
            <li key={s.id} className="shrink-0">
              <button
                onClick={() => go(i)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${i === step ? "bg-soft font-semibold" : "text-muted hover:text-ink"}`}
              >
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs ${i < step ? "bg-brand text-white" : i === step ? "bg-ink text-white" : "bg-line"}`}>
                  {i < step ? "✓" : i + 1}
                </span>
                {s.title}
              </button>
            </li>
          ))}
        </ol>

        <div className="min-w-0">
          <h2 className="text-2xl font-semibold">{STEPS[step]!.title}</h2>
          <p className="text-muted">{STEPS[step]!.sub}</p>

          <div className="mt-6 space-y-5">
            {STEPS[step]!.id === "basics" && (
              <>
                <F label="Startup name" error={err("name")}>
                  <input className="field" {...c("name")} placeholder="Shelterlink" />
                </F>
                <F label="One-liner" hint="What you do, for whom. Shown on every card." error={err("oneLiner")} count={[company.oneLiner.length, 140]}>
                  <input className="field" maxLength={140} {...c("oneLiner")} placeholder="Real-time shelter bed availability for SF outreach teams." />
                </F>
                <div className="grid gap-5 sm:grid-cols-2">
                  <F label="Sector" error={err("sector")}>
                    <select className="field" value={company.sector} onChange={(e) => setCompany((p) => ({ ...p, sector: e.target.value, subsector: "" }))}>
                      {SECTORS.map((s) => (
                        <option key={s.slug} value={s.slug}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </F>
                  <F label="Category" error={err("subsector")}>
                    <select className="field" {...c("subsector")}>
                      <option value="">Choose…</option>
                      {subs.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </F>
                  <F label="Location" hint="Neighborhood + city. SF startups get an SF-based badge." error={err("location")}>
                    <input className="field" {...c("location")} placeholder="Mission, San Francisco" />
                  </F>
                  <F label="Stage" error={err("stage")}>
                    <select className="field" {...c("stage")}>
                      {STAGES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </F>
                </div>
              </>
            )}

            {STEPS[step]!.id === "pitch" && (
              <>
                <F label="Problem" hint="The pain, in plain words. ≤280 characters." error={err("problem")} count={[company.problem.length, 280]}>
                  <textarea className="field" rows={3} maxLength={280} {...c("problem")} />
                </F>
                <F label="Target customer" hint="Who exactly feels this pain and pays." error={err("targetCustomer")}>
                  <input className="field" {...c("targetCustomer")} />
                </F>
                <F label="Market size" hint='One line of bottom-up math, e.g. "$1.2B: 4,000 cities × $300k/yr"' error={err("marketSize")}>
                  <input className="field" {...c("marketSize")} />
                </F>
                <F label="Why now" hint="What changed: technology, regulation, behavior." error={err("whyNow")}>
                  <textarea className="field" rows={2} {...c("whyNow")} />
                </F>
                <F label="Solution" hint="What you built and how it works." error={err("solution")}>
                  <textarea className="field" rows={3} {...c("solution")} />
                </F>
                <F label="Insight" hint="What do you know that others don't?" error={err("insight")}>
                  <textarea className="field" rows={2} {...c("insight")} />
                </F>
                <F label="Competition" hint="Who else, and why you win." error={err("competitors")}>
                  <textarea className="field" rows={2} {...c("competitors")} />
                </F>
                <F label="Business model" optional error={err("businessModel")}>
                  <input className="field" {...c("businessModel")} placeholder="$400/site/month, paid by the city" />
                </F>
                <div className="rounded-xl border border-line p-4">
                  <p className="font-medium">Show what you built</p>
                  <p className="hint mb-3">At least one is required.</p>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <F label="Demo video (≤2 min)" error={err("demoVideoUrl")}>
                      <input className="field" {...c("demoVideoUrl")} placeholder="https://" />
                    </F>
                    <F label="Live product" error={err("liveUrl")}>
                      <input className="field" {...c("liveUrl")} placeholder="https://" />
                    </F>
                    <F label="Deck" error={err("deckUrl")}>
                      <input className="field" {...c("deckUrl")} placeholder="https://" />
                    </F>
                  </div>
                </div>
                <F label="Cover image URL" optional hint="Shown on your card and round page (16:10 works best). Without one, you get a generated cover." error={err("coverUrl")}>
                  <input className="field" {...c("coverUrl")} placeholder="https://…/cover.jpg" />
                </F>
              </>
            )}

            {STEPS[step]!.id === "team" && (
              <>
                {team.map((m, i) => {
                  const set = (k: keyof Member, v: string | boolean) => setTeam((t) => t.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
                  const e = (k: string) => err(`team.${i}.${k}`);
                  return (
                    <fieldset key={i} className="rounded-xl border border-line p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <legend className="font-semibold">{i === 0 ? "You" : `Cofounder ${i}`}</legend>
                        {i > 0 && (
                          <button type="button" className="text-sm text-muted hover:text-danger" onClick={() => setTeam((t) => t.filter((_, j) => j !== i))}>
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <F label="Name" error={e("name")}>
                          <input className="field" value={m.name} onChange={(ev) => set("name", ev.target.value)} />
                        </F>
                        <F label="Title" error={e("title")}>
                          <input className="field" value={m.title} onChange={(ev) => set("title", ev.target.value)} placeholder="CEO" />
                        </F>
                      </div>
                      <div className="mt-4 space-y-4">
                        <F label="Headline" hint='e.g. "Ex-outreach coordinator, 6 years in the Tenderloin"' error={e("headline")}>
                          <input className="field" value={m.headline} onChange={(ev) => set("headline", ev.target.value)} />
                        </F>
                        <F label="Background" hint="Prior companies, schools, notable work." error={e("background")}>
                          <textarea className="field" rows={2} value={m.background} onChange={(ev) => set("background", ev.target.value)} />
                        </F>
                        <F label="Why you, for this problem?" optional hint="Founder–market fit. VCs read this closely." error={e("whyMe")}>
                          <textarea className="field" rows={2} value={m.whyMe} onChange={(ev) => set("whyMe", ev.target.value)} />
                        </F>
                        <F label="Previous startups" optional hint='e.g. "Routewise (acquired 2022)"' error={e("priorStartups")}>
                          <input className="field" value={m.priorStartups} onChange={(ev) => set("priorStartups", ev.target.value)} />
                        </F>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <F label="Photo URL" optional hint="Square headshot" error={e("photoUrl")}>
                            <input className="field" value={m.photoUrl} onChange={(ev) => set("photoUrl", ev.target.value)} placeholder="https://…/me.jpg" />
                          </F>
                          <F label="LinkedIn" optional error={e("linkedinUrl")}>
                            <input className="field" value={m.linkedinUrl} onChange={(ev) => set("linkedinUrl", ev.target.value)} placeholder="https://linkedin.com/in/…" />
                          </F>
                          <F label="GitHub / portfolio" optional error={e("githubUrl")}>
                            <input className="field" value={m.githubUrl} onChange={(ev) => set("githubUrl", ev.target.value)} placeholder="https://" />
                          </F>
                          <F label="Years working with cofounders" optional error={e("yearsTogether")}>
                            <input className="field" inputMode="numeric" value={m.yearsTogether} onChange={(ev) => set("yearsTogether", ev.target.value.replace(/\D/g, ""))} />
                          </F>
                          <F label="Equity %" optional error={e("equityPct")}>
                            <input className="field" inputMode="numeric" value={m.equityPct} onChange={(ev) => set("equityPct", ev.target.value.replace(/\D/g, ""))} />
                          </F>
                        </div>
                        <div className="flex flex-wrap gap-6">
                          <Check label="Technical (writes the code / builds the product)" checked={m.isTechnical} onChange={(v) => set("isTechnical", v)} />
                          <Check label="Full-time on this" checked={m.fullTime} onChange={(v) => set("fullTime", v)} />
                        </div>
                      </div>
                    </fieldset>
                  );
                })}
                {team.length < 5 && (
                  <button type="button" className="btn-outline" onClick={() => setTeam((t) => [...t, emptyMember()])}>
                    + Add cofounder
                  </button>
                )}
              </>
            )}

            {STEPS[step]!.id === "traction" && (
              <>
                <p className="rounded-lg bg-soft p-3 text-sm text-muted">
                  Optional, but strongly encouraged. Users, revenue, waitlist, LOIs, and pilots all count. Numbers show as <em>self-reported</em> until
                  verified. Pin one to show it on your card.
                </p>
                {metrics.map((m, i) => {
                  const set = (k: keyof MetricRow, v: string | boolean) => setMetrics((t) => t.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
                  const e = (k: string) => err(`metrics.${i}.${k}`);
                  return (
                    <div key={i} className="grid items-end gap-3 rounded-xl border border-line p-4 sm:grid-cols-[130px_1fr_130px_90px_auto]">
                      <F label="Type">
                        <select className="field" value={m.kind} onChange={(ev) => set("kind", ev.target.value)}>
                          {METRIC_KINDS.map((k) => (
                            <option key={k.value} value={k.value}>
                              {k.label}
                            </option>
                          ))}
                        </select>
                      </F>
                      <F label="Label" error={e("label")}>
                        <input className="field" value={m.label} onChange={(ev) => set("label", ev.target.value)} placeholder="Paying clinics" />
                      </F>
                      <F label="Value" error={e("value")}>
                        <input className="field tabular" inputMode="numeric" value={m.value} onChange={(ev) => set("value", ev.target.value.replace(/\D/g, ""))} />
                      </F>
                      <F label="Unit">
                        <input className="field" value={m.unit} onChange={(ev) => set("unit", ev.target.value)} placeholder="$, %, users" />
                      </F>
                      <div className="flex items-center gap-3 pb-2.5">
                        <Check
                          label="Pin"
                          checked={m.pinned}
                          onChange={(v) => setMetrics((t) => t.map((x, j) => ({ ...x, pinned: j === i ? v : v ? false : x.pinned })))}
                        />
                        <button type="button" className="text-sm text-muted hover:text-danger" onClick={() => setMetrics((t) => t.filter((_, j) => j !== i))}>
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
                {metrics.length < 6 && (
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => setMetrics((t) => [...t, { kind: "USERS", label: "", value: "", unit: "", pinned: t.length === 0 }])}
                  >
                    + Add metric
                  </button>
                )}
              </>
            )}

            {STEPS[step]!.id === "deal" && (
              <>
                <div className="grid gap-5 sm:grid-cols-3">
                  <Money label="Target raise" error={err("terms.targetAmount")} {...r("targetAmount")} />
                  <Money label="Minimum check" error={err("terms.minCheck")} {...r("minCheck")} />
                  <Money label="Floor valuation cap" hint="Lowest cap you'll accept" error={err("terms.floorCap")} {...r("floorCap")} />
                </div>
                <F label="Use of funds" hint='e.g. "55% engineering, 30% sales, 15% onboarding"' error={err("terms.useOfFunds")}>
                  <input className="field" {...r("useOfFunds")} />
                </F>
                <div className="grid gap-5 sm:grid-cols-[160px_1fr]">
                  <F label="Runway (months)" error={err("terms.runwayMonths")}>
                    <input className="field tabular" inputMode="numeric" {...r("runwayMonths")} />
                  </F>
                  <F label="This money gets you to…" hint="The milestone that sets up your next round." error={err("terms.milestone")}>
                    <input className="field" {...r("milestone")} placeholder="50 shelters live and one paid city contract" />
                  </F>
                </div>
                <div className="grid gap-5 sm:grid-cols-3">
                  <Money label="Raised before" optional error={err("terms.priorFunding")} {...r("priorFunding")} />
                  <F label="From whom" optional>
                    <input className="field" {...r("priorInvestors")} placeholder="Friends & family, grant" />
                  </F>
                  <Money label="Committed outside the auction" optional error={err("terms.committedOffPlatform")} {...r("committedOffPlatform")} />
                </div>
                <div className="grid gap-5 sm:grid-cols-3">
                  <F label="Legal entity" error={err("legal.entityType")}>
                    <select className="field" {...c("entityType")}>
                      {ENTITY_TYPES.map((e) => (
                        <option key={e.value} value={e.value}>
                          {e.label}
                        </option>
                      ))}
                    </select>
                  </F>
                  <F label="Option pool %" optional error={err("terms.optionPoolPct")}>
                    <input className="field tabular" inputMode="numeric" {...r("optionPoolPct")} placeholder="10" />
                  </F>
                  <F label="Accelerator" optional>
                    <input className="field" {...c("accelerator")} />
                  </F>
                </div>
                <Check label="All IP is assigned to the company" checked={company.ipAssigned} onChange={(v) => setCompany((p) => ({ ...p, ipAssigned: v }))} />
              </>
            )}

            {STEPS[step]!.id === "review" && (
              <>
                <div className="rounded-xl border border-line p-5">
                  <p className="text-xl font-semibold">{company.name || "Untitled"}</p>
                  <p className="text-muted">{company.oneLiner}</p>
                  <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                    <Sum k="Raising" v={money(Number(round.targetAmount))} />
                    <Sum k="Min check" v={money(Number(round.minCheck))} />
                    <Sum k="Floor cap" v={money(Number(round.floorCap))} />
                    <Sum k="Team" v={`${team.length} founder${team.length > 1 ? "s" : ""}`} />
                  </dl>
                </div>
                <F label="Round stays open for" hint="Investors bid until it closes. You can close early or extend once.">
                  <select className="field max-w-xs" {...r("durationDays")}>
                    {[3, 5, 7, 10, 14].map((d) => (
                      <option key={d} value={d}>
                        {d} days
                      </option>
                    ))}
                  </select>
                </F>
                {submitError && <p className="rounded-lg bg-danger/10 p-3 text-sm text-danger">{submitError}</p>}
                <div className="flex flex-wrap gap-3">
                  <button disabled={pending} onClick={() => submit(true)} className="btn-primary text-base">
                    {pending ? "Publishing…" : "Publish & open bidding"}
                  </button>
                  <button disabled={pending} onClick={() => submit(false)} className="btn-outline">
                    Save as draft
                  </button>
                </div>
                <p className="text-xs text-muted">Bids on Founder Market are non-binding indications of interest.</p>
              </>
            )}
          </div>

          {STEPS[step]!.id !== "review" && (
            <div className="mt-8 flex justify-between border-t border-line pt-6">
              <button type="button" className="btn-outline" disabled={step === 0} onClick={() => go(step - 1)}>
                Back
              </button>
              <button type="button" className="btn-dark" onClick={() => go(step + 1)}>
                Continue
              </button>
            </div>
          )}
        </div>

        <aside className="h-fit rounded-xl border border-line p-5 lg:sticky lg:top-[128px]">
          <p className="text-sm font-medium">Profile strength</p>
          <p className="mt-1 text-3xl font-bold tabular">{strength.pct}%</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-bar transition-[width]" style={{ width: `${strength.pct}%` }} />
          </div>
          {strength.todo.length > 0 ? (
            <ul className="mt-4 space-y-2 text-sm text-muted">
              {strength.todo.slice(0, 5).map((t) => (
                <li key={t} className="flex gap-2">
                  <span aria-hidden>○</span>
                  {t}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-brand-ink">Everything a VC looks for is here.</p>
          )}
        </aside>
      </div>
    </div>
  );
}

function F({ label, hint, error, optional, count, children }: { label: string; hint?: string; error?: string; optional?: boolean; count?: [number, number]; children: React.ReactNode }) {
  return (
    <div>
      <label className="label flex justify-between">
        <span>
          {label} {optional && <span className="font-normal text-muted">(optional)</span>}
        </span>
        {count && <span className="font-normal text-muted tabular">{count[0]}/{count[1]}</span>}
      </label>
      {children}
      {error ? <p className="mt-1 text-xs text-danger">{error}</p> : hint && <p className="hint">{hint}</p>}
    </div>
  );
}

function Money({ label, hint, error, optional, value, onChange }: { label: string; hint?: string; error?: string; optional?: boolean; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
  return (
    <F label={label} hint={`${money(Number(value) || 0)}${hint ? ` · ${hint}` : ""}`} error={error} optional={optional}>
      <input
        className="field tabular"
        inputMode="numeric"
        value={value}
        onChange={(e) => {
          e.target.value = e.target.value.replace(/\D/g, "");
          onChange(e);
        }}
      />
    </F>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[var(--brand)]" />
      {label}
    </label>
  );
}

function Sum({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-muted">{k}</dt>
      <dd className="font-semibold tabular">{v}</dd>
    </div>
  );
}
