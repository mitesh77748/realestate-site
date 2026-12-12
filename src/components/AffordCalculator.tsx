"use client";

import Link from "next/link";
import { useState } from "react";
import { formatCompactMoney, formatMoney } from "@/lib/format";
import { minDownPct, monthlyPayment } from "@/lib/loan";

/** Loan you can repay with a given EMI (inverse of monthlyPayment). */
function loanFor(emi: number, ratePct: number, years: number) {
  const n = years * 12;
  const r = ratePct / 100 / 12;
  if (emi <= 0) return 0;
  return r === 0 ? emi * n : (emi * (1 - Math.pow(1 + r, -n))) / r;
}

/**
 * Highest price a buyer can afford: banks usually keep all EMIs under about half of take-home pay
 * (FOIR), and lend at most 75–90% of the price (RBI limits), so savings must cover the rest.
 */
export function affordability(
  income: number,
  otherEmi: number,
  savings: number,
  rate: number,
  years: number,
  foir = 50,
) {
  const emi = Math.max(0, (income * foir) / 100 - otherEmi);
  const maxLoan = loanFor(emi, rate, years);
  let price = maxLoan + savings;
  // Lower the price until the savings cover the bank's minimum down payment.
  for (let i = 0; i < 4; i++)
    price = Math.min(price, savings / (minDownPct(price) / 100));
  price = Math.max(0, Math.floor(price / 100000) * 100000);
  const loan = Math.max(0, Math.min(maxLoan, price - savings));
  return {
    emi,
    maxLoan,
    price,
    loan,
    down: price - loan,
    realEmi: monthlyPayment(loan, rate, years),
  };
}

export function AffordCalculator() {
  const [income, setIncome] = useState(150000);
  const [other, setOther] = useState(0);
  const [savings, setSavings] = useState(2500000);
  const [rate, setRate] = useState(8.5);
  const [years, setYears] = useState(20);
  const a = affordability(income, other, savings, rate, years);

  const money = (
    label: string,
    value: number,
    set: (n: number) => void,
    step: number,
  ) => (
    <label className="block">
      <span className="label flex justify-between">
        <span>{label}</span>
        <span className="text-ink">{formatCompactMoney(value)}</span>
      </span>
      <input
        type="number"
        min={0}
        step={step}
        value={value}
        onChange={(e) => set(Math.max(0, Number(e.target.value)))}
        className="field"
      />
    </label>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
      <div className="space-y-5">
        {money(
          "Take-home pay per month (₹), all earning applicants",
          income,
          setIncome,
          5000,
        )}
        {money("EMIs you already pay per month (₹)", other, setOther, 1000)}
        {money(
          "Savings for down payment and costs (₹)",
          savings,
          setSavings,
          100000,
        )}
        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className="label">Interest rate (% p.a.)</span>
            <input
              type="number"
              min={0}
              max={20}
              step={0.05}
              value={rate}
              onChange={(e) => setRate(Math.max(0, Number(e.target.value)))}
              className="field"
            />
          </label>
          <label className="block">
            <span className="label">Loan tenure</span>
            <select
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
              className="field"
            >
              {[10, 15, 20, 25, 30].map((y) => (
                <option key={y} value={y}>
                  {y} years
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className="rounded-2xl bg-ink p-6 text-white">
        <p className="text-sm text-white/70">
          You could afford a home of about
        </p>
        <p className="mt-1 font-serif text-4xl">
          {formatCompactMoney(a.price)}
        </p>
        <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-white/60">Home loan</dt>
            <dd className="font-semibold">
              {formatCompactMoney(Math.round(a.loan))}
            </dd>
          </div>
          <div>
            <dt className="text-white/60">From savings</dt>
            <dd className="font-semibold">
              {formatCompactMoney(Math.round(a.down))}
            </dd>
          </div>
          <div>
            <dt className="text-white/60">EMI</dt>
            <dd className="font-semibold">
              {formatMoney(Math.round(a.realEmi))} /month
            </dd>
          </div>
          <div>
            <dt className="text-white/60">EMI limit (50% of pay)</dt>
            <dd className="font-semibold">{formatMoney(Math.round(a.emi))}</dd>
          </div>
        </dl>
        {a.price > 0 && (
          <Link
            href={`/properties?purpose=sale&maxPrice=${a.price}`}
            className="btn btn-gold mt-6 w-full"
          >
            See homes up to {formatCompactMoney(a.price)}
          </Link>
        )}
        <p className="mt-5 text-[11px] leading-relaxed text-white/50">
          Estimate only. Banks look at your credit score, age and job too. Keep
          about 7–10% of the price aside for stamp duty, registration and fees.
        </p>
      </div>
    </div>
  );
}
