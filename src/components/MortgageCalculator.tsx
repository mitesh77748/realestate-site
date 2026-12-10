"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/format";

export function monthlyPayment(loan: number, ratePct: number, years: number) {
  const n = years * 12;
  const r = ratePct / 100 / 12;
  if (loan <= 0 || n <= 0) return 0;
  if (r === 0) return loan / n;
  return (loan * r) / (1 - Math.pow(1 + r, -n));
}

export function MortgageCalculator({ initialPrice = 750000, compact = false }: { initialPrice?: number; compact?: boolean }) {
  const [price, setPrice] = useState(initialPrice);
  const [downPct, setDownPct] = useState(20);
  const [rate, setRate] = useState(6.5);
  const [years, setYears] = useState(30);

  const down = Math.round((price * downPct) / 100);
  const loan = Math.max(0, price - down);
  const monthly = monthlyPayment(loan, rate, years);
  const totalInterest = Math.max(0, monthly * years * 12 - loan);
  const interestShare = loan > 0 ? totalInterest / (totalInterest + loan) : 0;

  return (
    <div className={`grid gap-8 ${compact ? "" : "lg:grid-cols-[1.2fr_1fr]"}`}>
      <div className="space-y-5">
        <label className="block">
          <span className="label">Property price</span>
          <input
            type="number"
            min={0}
            step={10000}
            value={price}
            onChange={(e) => setPrice(Math.max(0, Number(e.target.value)))}
            className="field"
          />
        </label>
        <label className="block">
          <span className="label flex justify-between">
            <span>Down payment</span>
            <span className="text-ink">
              {downPct}% · {formatMoney(down)}
            </span>
          </span>
          <input type="range" min={5} max={80} step={1} value={downPct} onChange={(e) => setDownPct(Number(e.target.value))} className="w-full accent-gold" />
        </label>
        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className="label">Interest rate (%)</span>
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
            <span className="label">Term</span>
            <select value={years} onChange={(e) => setYears(Number(e.target.value))} className="field">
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
        <p className="text-sm text-white/70">Estimated monthly payment</p>
        <p className="mt-1 font-serif text-4xl">{formatMoney(Math.round(monthly))}</p>
        <p className="text-xs text-white/60">Principal & interest</p>
        <div className="mt-6 flex h-3 overflow-hidden rounded-full bg-white/10">
          <span className="bg-gold" style={{ width: `${(1 - interestShare) * 100}%` }} />
          <span className="bg-white/40" style={{ width: `${interestShare * 100}%` }} />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="flex items-center gap-1.5 text-white/60">
              <span className="size-2 rounded-full bg-gold" /> Loan amount
            </dt>
            <dd className="font-semibold">{formatMoney(loan)}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-white/60">
              <span className="size-2 rounded-full bg-white/40" /> Total interest
            </dt>
            <dd className="font-semibold">{formatMoney(Math.round(totalInterest))}</dd>
          </div>
        </dl>
        <p className="mt-5 text-[11px] leading-relaxed text-white/50">
          Estimate only. Taxes, insurance and HOA fees are not included. Speak to a licensed lender for a quote.
        </p>
      </div>
    </div>
  );
}
