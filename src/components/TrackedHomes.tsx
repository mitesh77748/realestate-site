"use client";

import Link from "next/link";
import { LineChart, Trash2 } from "lucide-react";
import { formatCompactMoney, formatDate } from "@/lib/format";
import { untrackHome, useTracked } from "@/lib/tracked";
import { estimate, grownValue } from "@/lib/valuation";

/** Homes whose value this browser tracks: value when tracked, today's estimate and in 5 years. */
export function TrackedHomes() {
  const list = useTracked();
  if (list.length === 0)
    return (
      <p className="card p-6 text-sm text-muted">
        <LineChart className="mr-2 inline size-4 text-gold" />
        Not tracking any home yet. Get an{" "}
        <Link href="/valuation" className="font-semibold text-ink underline">
          instant valuation
        </Link>{" "}
        and press “Track this home’s value”.
      </p>
    );
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {list.map((t) => {
        const now = estimate(t.input)?.mid ?? t.value;
        const change = ((now - t.value) / t.value) * 100;
        return (
          <li key={t.id} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-serif text-lg">{t.label}</p>
                <p className="text-xs text-muted">
                  Tracked since {formatDate(t.at.slice(0, 10))}
                </p>
              </div>
              <button
                type="button"
                onClick={() => untrackHome(t.id)}
                aria-label={`Stop tracking ${t.label}`}
                className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-muted hover:text-ink"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
              <div>
                <dt className="text-muted">When tracked</dt>
                <dd className="font-semibold">{formatCompactMoney(t.value)}</dd>
              </div>
              <div>
                <dt className="text-muted">Today</dt>
                <dd className="font-semibold">
                  {formatCompactMoney(now)}{" "}
                  <span
                    className={change >= 0 ? "text-success" : "text-red-600"}
                  >
                    {change >= 0 ? "+" : ""}
                    {change.toFixed(1)}%
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-muted">In 5 years*</dt>
                <dd className="font-semibold">
                  {formatCompactMoney(grownValue(now, t.input.area, 5))}
                </dd>
              </div>
            </dl>
          </li>
        );
      })}
      <li className="text-xs text-muted sm:col-span-2">
        * If prices keep rising at the locality’s recent rate. Sample figures.
      </li>
    </ul>
  );
}
