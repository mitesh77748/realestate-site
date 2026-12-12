"use client";

import Link from "next/link";
import { useState } from "react";
import { BellRing, Check, TrendingDown, TrendingUp } from "lucide-react";
import { areas, cities } from "@/data/areas";
import {
  formatCompactMoney,
  formatMoney,
  formatNumber,
  typeLabels,
} from "@/lib/format";
import { trackHome, useTracked } from "@/lib/tracked";
import { estimate, type ValuationInput } from "@/lib/valuation";
import type { PropertyType } from "@/lib/types";

const types: PropertyType[] = [
  "apartment",
  "penthouse",
  "villa",
  "house",
  "townhouse",
  "office",
  "retail",
  "warehouse",
  "land",
];

/** Instant valuation: a price range from sample locality rates, with the reasons shown. */
export function ValuationTool() {
  const [v, setV] = useState<ValuationInput>({
    area: "powai",
    type: "apartment",
    sqft: 1100,
    beds: 2,
    floor: 8,
    age: 5,
    facing: "East",
    furnishing: "Semi-furnished",
    parking: 1,
  });
  const set = <K extends keyof ValuationInput>(k: K, val: ValuationInput[K]) =>
    setV((o) => ({ ...o, [k]: val }));
  const e = estimate(v);
  const area = areas.find((a) => a.slug === v.area);
  const label = `${v.beds ? `${v.beds} BHK ` : ""}${typeLabels[v.type]}, ${area?.name}`;
  const tracked = useTracked().some(
    (t) => t.label === label && t.input.sqft === v.sqft,
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="label">Locality</span>
          <select
            className="field"
            value={v.area}
            onChange={(x) => set("area", x.target.value)}
          >
            {cities.map((c) => (
              <optgroup key={c.slug} label={c.name}>
                {areas
                  .filter((a) => a.city === c.slug)
                  .map((a) => (
                    <option key={a.slug} value={a.slug}>
                      {a.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">Property type</span>
          <select
            className="field"
            value={v.type}
            onChange={(x) => set("type", x.target.value as PropertyType)}
          >
            {types.map((t) => (
              <option key={t} value={t}>
                {typeLabels[t]}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">Carpet area (sq ft)</span>
          <input
            className="field"
            type="number"
            min={100}
            step={50}
            value={v.sqft}
            onChange={(x) => set("sqft", Math.max(0, Number(x.target.value)))}
          />
        </label>
        <label className="block">
          <span className="label">Bedrooms</span>
          <select
            className="field"
            value={v.beds}
            onChange={(x) => set("beds", Number(x.target.value))}
          >
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n === 0 ? "Not applicable" : `${n} BHK`}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">Floor</span>
          <input
            className="field"
            type="number"
            min={0}
            max={120}
            value={v.floor}
            onChange={(x) => set("floor", Math.max(0, Number(x.target.value)))}
          />
        </label>
        <label className="block">
          <span className="label">Building age (years)</span>
          <input
            className="field"
            type="number"
            min={0}
            max={80}
            value={v.age}
            onChange={(x) => set("age", Math.max(0, Number(x.target.value)))}
          />
        </label>
        <label className="block">
          <span className="label">Facing</span>
          <select
            className="field"
            value={v.facing}
            onChange={(x) => set("facing", x.target.value)}
          >
            {[
              "North",
              "North-East",
              "East",
              "South-East",
              "South",
              "South-West",
              "West",
              "North-West",
            ].map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">Furnishing</span>
          <select
            className="field"
            value={v.furnishing}
            onChange={(x) =>
              set("furnishing", x.target.value as ValuationInput["furnishing"])
            }
          >
            {["Unfurnished", "Semi-furnished", "Fully furnished"].map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">Car parks</span>
          <input
            className="field"
            type="number"
            min={0}
            max={10}
            value={v.parking}
            onChange={(x) =>
              set("parking", Math.max(0, Number(x.target.value)))
            }
          />
        </label>
      </div>

      {e && (
        <div className="rounded-2xl bg-ink p-6 text-white">
          <p className="text-sm text-white/70">Estimated value</p>
          <p className="mt-1 font-serif text-4xl">
            {formatCompactMoney(e.mid)}
          </p>
          <p className="text-sm text-white/70">
            Likely range {formatCompactMoney(e.low)} –{" "}
            {formatCompactMoney(e.high)}
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-white/60">Rate</dt>
              <dd className="font-semibold">{formatMoney(e.rate)} /sq ft</dd>
            </div>
            <div>
              <dt className="text-white/60">Likely rent</dt>
              <dd className="font-semibold">{formatMoney(e.rent)} /month</dd>
            </div>
            <div>
              <dt className="text-white/60">Locality average</dt>
              <dd className="font-semibold">
                {formatMoney(e.baseRate)} /sq ft
              </dd>
            </div>
            <div>
              <dt className="text-white/60">Prices last year</dt>
              <dd className="font-semibold">+{e.growth}%</dd>
            </div>
          </dl>
          {e.why.length > 0 && (
            <ul className="mt-5 space-y-1.5 border-t border-white/15 pt-4 text-sm">
              {e.why.map((w) => (
                <li
                  key={w.label}
                  className="flex items-start justify-between gap-3"
                >
                  <span className="flex items-start gap-2 text-white/80">
                    {w.pct > 0 ? (
                      <TrendingUp className="mt-0.5 size-4 shrink-0 text-gold" />
                    ) : (
                      <TrendingDown className="mt-0.5 size-4 shrink-0 text-white/50" />
                    )}
                    {w.label}
                  </span>
                  <span className="font-semibold">
                    {w.pct > 0 ? "+" : ""}
                    {w.pct}%
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={tracked}
              onClick={() => trackHome(label, v, e.mid)}
              className="btn btn-gold"
            >
              {tracked ? (
                <>
                  <Check className="size-4" /> Tracking
                </>
              ) : (
                <>
                  <BellRing className="size-4" /> Track this home&apos;s value
                </>
              )}
            </button>
            <Link href="#advisor" className="btn btn-ghost-light">
              Get an exact valuation
            </Link>
          </div>
          {e.comparables.length > 0 && (
            <div className="mt-6 border-t border-white/15 pt-4 text-sm">
              <p className="text-white/60">Listed nearby</p>
              <ul className="mt-2 space-y-1">
                {e.comparables.map((c) => (
                  <li key={c.slug} className="flex justify-between gap-3">
                    <Link
                      href={`/properties/${c.slug}`}
                      className="line-clamp-1 hover:underline"
                    >
                      {c.title}
                    </Link>
                    <span className="shrink-0 text-white/70">
                      {formatMoney(c.rate)}/sq ft · {formatNumber(c.sqft)} sq ft
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-5 text-[11px] leading-relaxed text-white/50">
            An automatic estimate from sample locality rates, not a formal
            valuation. Society, view, condition and recent deals change the real
            price.
          </p>
        </div>
      )}
    </div>
  );
}
