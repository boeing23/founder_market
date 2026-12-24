"use client";

import { useState, useTransition } from "react";
import { updateInvestorProfile } from "@/app/actions/investor";
import { money } from "@/lib/format";

type Profile = {
  name: string;
  firm: string;
  headline: string;
  location: string;
  linkedinUrl: string;
  checkMin: string;
  checkMax: string;
  sectors: string;
  thesis: string;
};

export function InvestorProfileForm({ initial }: { initial: Profile }) {
  const [p, setP] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const f = (k: keyof Profile, digits = false) => ({
    id: k,
    value: p[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setP((x) => ({ ...x, [k]: digits ? e.target.value.replace(/\D/g, "") : e.target.value })),
  });

  return (
    <form
      className="space-y-4 rounded-xl border border-line p-5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await updateInvestorProfile(p);
          setMsg(r.ok ? { ok: true, text: "Profile saved" } : { ok: false, text: r.error });
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="name">
            Name
          </label>
          <input className="field" {...f("name")} />
        </div>
        <div>
          <label className="label" htmlFor="firm">
            Firm
          </label>
          <input className="field" {...f("firm")} placeholder="Blank = angel" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="headline">
          Headline
        </label>
        <input className="field" {...f("headline")} placeholder="GP, pre-seed civic & climate" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="checkMin">
            Typical min check
          </label>
          <input className="field tabular" inputMode="numeric" {...f("checkMin", true)} />
          <p className="hint">{money(Number(p.checkMin) || 0)}</p>
        </div>
        <div>
          <label className="label" htmlFor="checkMax">
            Typical max check
          </label>
          <input className="field tabular" inputMode="numeric" {...f("checkMax", true)} />
          <p className="hint">{money(Number(p.checkMax) || 0)}</p>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="sectors">
          Sectors
        </label>
        <input className="field" {...f("sectors")} placeholder="Civic, Climate, Hardware" />
      </div>
      <div>
        <label className="label" htmlFor="thesis">
          Thesis
        </label>
        <textarea className="field" rows={3} {...f("thesis")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="location">
            Location
          </label>
          <input className="field" {...f("location")} />
        </div>
        <div>
          <label className="label" htmlFor="linkedinUrl">
            LinkedIn
          </label>
          <input className="field" {...f("linkedinUrl")} placeholder="https://" />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn-dark">
          {pending ? "Saving…" : "Save profile"}
        </button>
        {msg && <p className={`text-sm ${msg.ok ? "text-brand-ink" : "text-danger"}`}>{msg.text}</p>}
      </div>
    </form>
  );
}
