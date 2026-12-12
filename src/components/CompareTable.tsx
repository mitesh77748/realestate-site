"use client";

import Image from "next/image";
import Link from "next/link";
import { Scale, X } from "lucide-react";
import { clearCompare, toggleCompare, useCompare } from "@/lib/compare";

/** One row. With nums and better, the best of the homes shown is marked in gold. */
export type CompareRow = {
  label: string;
  values: Record<string, string>;
  nums?: Record<string, number>;
  better?: "low" | "high";
};

function bestOf(r: CompareRow, slugs: string[]) {
  if (!r.nums || !r.better || slugs.length < 2) return undefined;
  const vals = slugs
    .map((s) => r.nums![s])
    .filter((n): n is number => typeof n === "number");
  if (vals.length < 2) return undefined;
  return r.better === "low" ? Math.min(...vals) : Math.max(...vals);
}
export type CompareHome = {
  slug: string;
  title: string;
  image: string;
  price: string;
};

/** Side-by-side table of the homes this browser picked. Rows are prepared on the server. */
export function CompareTable({
  homes,
  rows,
}: {
  homes: CompareHome[];
  rows: CompareRow[];
}) {
  const picked = useCompare();
  const shown = picked
    .map((s) => homes.find((h) => h.slug === s))
    .filter((h): h is CompareHome => Boolean(h));

  if (shown.length === 0)
    return (
      <div className="card flex flex-col items-center gap-3 px-6 py-20 text-center">
        <Scale className="size-10 text-gold" />
        <h2 className="font-serif text-2xl">Nothing to compare yet</h2>
        <p className="max-w-md text-muted">
          Tap the scales icon on up to 4 properties, then come back here to see
          them side by side.
        </p>
        <Link href="/properties" className="btn btn-primary mt-2">
          Browse properties
        </Link>
      </div>
    );

  return (
    <div>
      <div className="mb-4 flex items-center justify-between text-sm">
        <p className="text-muted">
          <span className="font-semibold text-ink">{shown.length}</span> of 4
          homes. Gold marks the best value in each row.
        </p>
        <button
          type="button"
          onClick={clearCompare}
          className="font-semibold text-muted hover:text-ink"
        >
          Clear all
        </button>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[640px] table-fixed border-collapse text-sm">
          <thead>
            <tr>
              <th className="w-36 p-4" />
              {shown.map((h) => (
                <th
                  key={h.slug}
                  className="p-4 text-left align-top font-normal"
                >
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-sand">
                    <Image
                      src={h.image}
                      alt=""
                      fill
                      sizes="240px"
                      className="object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => toggleCompare(h.slug)}
                      aria-label={`Remove ${h.title}`}
                      className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-white/95 shadow-card"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                  <p className="mt-3 text-lg font-bold">{h.price}</p>
                  <Link
                    href={`/properties/${h.slug}`}
                    className="mt-1 line-clamp-2 font-serif text-base hover:underline"
                  >
                    {h.title}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const best = bestOf(
                r,
                shown.map((h) => h.slug),
              );
              return (
                <tr key={r.label} className="border-t border-line">
                  <th
                    scope="row"
                    className="p-4 text-left font-medium text-muted"
                  >
                    {r.label}
                  </th>
                  {shown.map((h) => (
                    <td
                      key={h.slug}
                      className={`p-4 ${best !== undefined && r.nums?.[h.slug] === best ? "font-semibold text-gold-dark" : ""}`}
                    >
                      {r.values[h.slug] ?? "–"}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
