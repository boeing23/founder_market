"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { loginAction, signupAction } from "@/app/actions/auth";

const DEMO = [
  { label: "Founder demo", email: "maya@demo.co", who: "Maya · Shelterlink" },
  { label: "Investor demo", email: "alex@demo.co", who: "Alex · Mission Street Ventures" },
];

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  const email = useRef<HTMLInputElement>(null);
  const password = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-6">
      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value={next ?? ""} />
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input ref={email} id="email" name="email" type="email" autoComplete="email" required className="field" />
        </div>
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input ref={password} id="password" name="password" type="password" autoComplete="current-password" required className="field" />
        </div>
        {state?.error && <p className="text-sm text-danger">{state.error}</p>}
        <button disabled={pending} className="btn-primary w-full text-base">
          {pending ? "Logging in…" : "Log in"}
        </button>
      </form>

      <div className="rounded-xl bg-soft p-4">
        <p className="text-sm font-medium">Demo accounts (password: demo1234)</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {DEMO.map((d) => (
            <button
              key={d.email}
              type="button"
              className="rounded-lg border border-line bg-white px-3 py-2 text-left text-sm hover:border-ink"
              onClick={() => {
                if (email.current) email.current.value = d.email;
                if (password.current) password.current.value = "demo1234";
              }}
            >
              <span className="block font-medium">{d.label}</span>
              <span className="text-muted">{d.who}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link href="/signup" className="font-medium text-ink underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}

export function SignupForm({ defaultRole }: { defaultRole: "FOUNDER" | "INVESTOR" }) {
  const [state, action, pending] = useActionState(signupAction, undefined);
  const [role, setRole] = useState(defaultRole);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="role" value={role} />
      <div role="radiogroup" aria-label="I am a" className="grid grid-cols-2 gap-2 rounded-xl bg-soft p-1">
        {(
          [
            ["FOUNDER", "I'm a founder", "Raise my first round"],
            ["INVESTOR", "I'm an investor", "Bid on rounds"],
          ] as const
        ).map(([v, t, d]) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={role === v}
            onClick={() => setRole(v)}
            className={`rounded-lg px-3 py-2.5 text-left transition ${role === v ? "bg-white shadow-sm ring-1 ring-line" : "text-muted hover:text-ink"}`}
          >
            <span className="block font-medium">{t}</span>
            <span className="text-xs">{d}</span>
          </button>
        ))}
      </div>
      <div>
        <label className="label" htmlFor="name">
          Full name
        </label>
        <input id="name" name="name" required className="field" autoComplete="name" />
      </div>
      {role === "INVESTOR" && (
        <div>
          <label className="label" htmlFor="firm">
            Firm <span className="font-normal text-muted">(leave blank if you invest as an angel)</span>
          </label>
          <input id="firm" name="firm" className="field" autoComplete="organization" />
        </div>
      )}
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input id="email" name="email" type="email" required className="field" autoComplete="email" />
      </div>
      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <input id="password" name="password" type="password" minLength={8} required className="field" autoComplete="new-password" />
        <p className="hint">At least 8 characters</p>
      </div>
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
      <button disabled={pending} className="btn-primary w-full text-base">
        {pending ? "Creating account…" : role === "FOUNDER" ? "Create account & list my round" : "Create investor account"}
      </button>
      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-ink underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
