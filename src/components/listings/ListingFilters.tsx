"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Box, LayoutGrid, Map as MapIcon, Search, SlidersHorizontal, X } from "lucide-react";
import { bedOptions, cityOptions, rentPriceSteps, salePriceSteps, shortMoney, toQuery, typeOptions } from "@/lib/filters";
import type { SearchFilters } from "@/lib/search";

type Props = {
  filters: SearchFilters;
  view: "grid" | "map";
  count: number;
};

export function ListingFilters({ filters, view, count }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(filters.q ?? "");
  const [more, setMore] = useState(false);

  const apply = (patch: Partial<SearchFilters> & { view?: "grid" | "map" }) => {
    const { view: nextView = view, ...rest } = patch;
    const next: SearchFilters = { ...filters, ...rest };
    // Type must belong to the chosen category.
    if (rest.category && next.type) {
      const t = typeOptions.find((o) => o.value === next.type);
      if (t && t.category !== rest.category) next.type = undefined;
    }
    const query = toQuery({ ...next, view: nextView === "map" ? "map" : undefined });
    startTransition(() => router.push(`${pathname}${query}`, { scroll: false }));
  };

  const prices = filters.purpose === "rent" ? rentPriceSteps : salePriceSteps;
  const types = typeOptions.filter((t) => !filters.category || t.category === filters.category);
  const activeCount = [filters.type, filters.minPrice, filters.maxPrice, filters.beds, filters.baths, filters.status, filters.tour].filter(Boolean).length;

  return (
    <div data-gate="filters" className={`transition-opacity ${pending ? "opacity-60" : ""}`}>
      {/* Main bar */}
      <div className="card flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
        <div className="flex shrink-0 rounded-full bg-cream p-1 text-sm font-semibold">
          {([
            [undefined, "All"],
            ["sale", "Buy"],
            ["rent", "Rent"],
          ] as const).map(([value, label]) => (
            <button
              key={label}
              type="button"
              onClick={() => apply({ purpose: value, minPrice: undefined, maxPrice: undefined })}
              className={`rounded-full px-4 py-1.5 transition-colors ${filters.purpose === value ? "bg-ink text-white" : "text-ink/70 hover:text-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <form
          className="relative flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            apply({ q: q.trim() || undefined });
          }}
        >
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Locality, project or builder — press Enter"
            className="field pl-10"
            aria-label="Search location or keyword"
          />
        </form>

        <div className="grid grid-cols-2 gap-2 sm:flex">
          <select
            value={filters.city ?? ""}
            onChange={(e) => apply({ city: e.target.value || undefined })}
            className="field col-span-2 sm:w-36"
            aria-label="City"
          >
            <option value="">All cities</option>
            {cityOptions.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            value={filters.category ?? ""}
            onChange={(e) => apply({ category: (e.target.value || undefined) as SearchFilters["category"] })}
            className="field sm:w-40"
            aria-label="Category"
          >
            <option value="">All categories</option>
            <option value="residential">Residential</option>
            <option value="commercial">Commercial</option>
            <option value="land">Plots</option>
          </select>
          <select
            value={filters.type ?? ""}
            onChange={(e) => apply({ type: (e.target.value || undefined) as SearchFilters["type"] })}
            className="field sm:w-36"
            aria-label="Property type"
          >
            <option value="">All types</option>
            {types.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <button type="button" onClick={() => setMore((m) => !m)} className="btn btn-outline col-span-2 sm:col-span-1">
            <SlidersHorizontal className="size-4" /> Filters
            {activeCount > 0 && <span className="grid size-5 place-items-center rounded-full bg-gold text-[10px] text-white">{activeCount}</span>}
          </button>
        </div>
      </div>

      {/* More filters */}
      {more && (
        <div className="card mt-3 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-6">
          <label>
            <span className="label">Min budget</span>
            <select value={filters.minPrice ?? ""} onChange={(e) => apply({ minPrice: Number(e.target.value) || undefined })} className="field">
              <option value="">No min</option>
              {prices.map((p) => (
                <option key={p} value={p}>
                  {shortMoney(p)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Max budget</span>
            <select value={filters.maxPrice ?? ""} onChange={(e) => apply({ maxPrice: Number(e.target.value) || undefined })} className="field">
              <option value="">No max</option>
              {prices.map((p) => (
                <option key={p} value={p}>
                  {shortMoney(p)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">BHK</span>
            <select value={filters.beds ?? ""} onChange={(e) => apply({ beds: Number(e.target.value) || undefined })} className="field">
              <option value="">Any</option>
              {bedOptions.map((b) => (
                <option key={b} value={b}>
                  {b}+ BHK
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Bathrooms</span>
            <select value={filters.baths ?? ""} onChange={(e) => apply({ baths: Number(e.target.value) || undefined })} className="field">
              <option value="">Any</option>
              {[1, 2, 3, 4].map((b) => (
                <option key={b} value={b}>
                  {b}+
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Possession</span>
            <select
              value={filters.status ?? ""}
              onChange={(e) => apply({ status: (e.target.value || undefined) as SearchFilters["status"] })}
              className="field"
            >
              <option value="">Any</option>
              <option value="ready">Ready to move</option>
              <option value="off-plan">Under construction</option>
            </select>
          </label>
          <div className="flex flex-col justify-end gap-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3.5 py-2.5 text-sm font-medium">
              <input type="checkbox" checked={Boolean(filters.tour)} onChange={(e) => apply({ tour: e.target.checked || undefined })} className="accent-gold" />
              <Box className="size-4 text-gold" /> 3D tour only
            </label>
          </div>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={() =>
                apply({ type: undefined, minPrice: undefined, maxPrice: undefined, beds: undefined, baths: undefined, status: undefined, tour: undefined })
              }
              className="inline-flex items-center gap-1 text-sm font-semibold text-gold-dark lg:col-span-6"
            >
              <X className="size-4" /> Clear filters
            </button>
          )}
        </div>
      )}

      {/* Result bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          <span className="font-semibold text-ink">{count}</span> {count === 1 ? "property" : "properties"} found
        </p>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm">
            <span className="text-muted">Sort</span>
            <select
              value={filters.sort ?? "newest"}
              onChange={(e) => apply({ sort: e.target.value === "newest" ? undefined : (e.target.value as SearchFilters["sort"]) })}
              className="field w-auto py-2"
            >
              <option value="newest">Newest</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="size">Largest carpet area</option>
            </select>
          </label>
          <div className="flex rounded-full border border-line p-1">
            <button
              type="button"
              onClick={() => apply({ view: "grid" })}
              className={`grid size-8 place-items-center rounded-full ${view === "grid" ? "bg-ink text-white" : "text-ink/60"}`}
              aria-label="Grid view"
              aria-pressed={view === "grid"}
            >
              <LayoutGrid className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => apply({ view: "map" })}
              className={`grid size-8 place-items-center rounded-full ${view === "map" ? "bg-ink text-white" : "text-ink/60"}`}
              aria-label="Map view"
              aria-pressed={view === "map"}
            >
              <MapIcon className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
