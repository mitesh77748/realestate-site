"use client";

import Link from "next/link";
import { useState } from "react";
import { dealsApi, useAccount } from "@/lib/account-client";
import { formatCompactMoney } from "@/lib/format";

/** Home-loan application for members; our loan desk compares partner banks and calls back. */
export function LoanApplication() {
  const { user, loading, flags } = useAccount();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [amount, setAmount] = useState(5000000);
  const [years, setYears] = useState(20);
  if (loading)
    return <div className="h-40 animate-pulse rounded-2xl bg-cream" />;
  if (flags.applications === false)
    return (
      <p className="text-muted">
        Online applications are paused. Please call us and our loan desk will
        help.
      </p>
    );
  if (!user)
    return (
      <div className="card p-6">
        <p className="font-serif text-xl">Apply online in two minutes</p>
        <p className="mt-1 text-sm text-muted">
          Log in so you can track your application and attach salary slips
          safely.
        </p>
        <Link href="/account/login" className="btn btn-primary mt-4">
          Log in or create an account
        </Link>
      </div>
    );
  const r = 8.5 / 1200;
  const emi = Math.round((amount * r) / (1 - Math.pow(1 + r, -years * 12)));

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
    setBusy(true);
    const d = await dealsApi("apply-loan", f);
    setBusy(false);
    setMsg(
      d.ok
        ? {
            ok: true,
            text: "Application received. Our loan desk will call you within one working day. Track it on your account page.",
          }
        : { ok: false, text: d.error ?? "Something went wrong." },
    );
    if (d.ok) e.currentTarget.reset();
  }

  return (
    <form onSubmit={send} className="card grid gap-4 p-6 sm:grid-cols-2">
      <label className="block">
        <span className="label">Loan amount (₹)</span>
        <input
          name="amount"
          inputMode="numeric"
          value={amount}
          onChange={(e) =>
            setAmount(Number(e.target.value.replace(/\D/g, "")) || 0)
          }
          required
          className="field"
        />
        <span className="mt-1 block text-xs text-muted">
          {formatCompactMoney(amount)}
        </span>
      </label>
      <label className="block">
        <span className="label">Tenure (years)</span>
        <input
          name="years"
          type="number"
          min={1}
          max={30}
          value={years}
          onChange={(e) => setYears(Number(e.target.value) || 1)}
          required
          className="field"
        />
        <span className="mt-1 block text-xs text-muted">
          EMI about {formatCompactMoney(emi)}/month at 8.5%
        </span>
      </label>
      <label className="block">
        <span className="label">Monthly take-home (₹)</span>
        <input name="income" inputMode="numeric" required className="field" />
      </label>
      <label className="block">
        <span className="label">Employment</span>
        <select name="job" className="field">
          {["Salaried", "Self-employed", "Business owner", "NRI"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="label">City</span>
        <input name="city" className="field" placeholder="e.g. Pune" />
      </label>
      <label className="block">
        <span className="label">Mobile number</span>
        <input
          name="phone"
          type="tel"
          defaultValue={user.phone}
          required
          className="field"
        />
      </label>
      {msg && (
        <p
          role="status"
          className={`rounded-lg px-3 py-2 text-sm sm:col-span-2 ${msg.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-700"}`}
        >
          {msg.text}
        </p>
      )}
      <button disabled={busy} className="btn btn-primary sm:col-span-2">
        {busy ? "Sending…" : "Apply for a home loan"}
      </button>
      <p className="text-xs text-muted sm:col-span-2">
        Attach salary slips and bank statements from Account → Documents; our
        loan desk will ask for them when needed.
      </p>
    </form>
  );
}
