"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";
import { bedOptions, cityOptions, rentPriceSteps, salePriceSteps, shortMoney, typeOptions } from "@/lib/filters";

/**
 * The home page's search filter, pinned under the header so it stays in view while scrolling.
 * It only shows on the home page; other pages have their own filters.
 */
export function TopFilterBar({ areaNames }: { areaNames: string[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mode, setMode] = useState<"sale" | "rent">("sale");
  const [city, setCity] = useState("");
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [beds, setBeds] = useState("");

  if (pathname !== "/") return null;

  const prices = mode === "rent" ? rentPriceSteps : salePriceSteps;
  const types = typeOptions.filter((t) => t.category === "residential");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams({ purpose: mode });
    if (city) params.set("city", city);
    if (q.trim()) params.set("q", q.trim());
    if (type) params.set("type", type);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (beds) params.set("beds", beds);
    router.push(`/properties?${params.toString()}`);
  }

  return (
    <div className="border-b border-line bg-white/95 shadow-sm backdrop-blur-md">
      <form data-gate="search" onSubmit={submit} className="container-x flex items-center gap-2 py-2">
        <div className="hidden shrink-0 rounded-full bg-cream p-0.5 sm:flex" role="tablist" aria-label="Buy or rent">
          {(["sale", "rent"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m);
                setMaxPrice("");
              }}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                mode === m ? "bg-ink text-white" : "text-ink/70 hover:text-ink"
              }`}
            >
              {m === "sale" ? "Buy" : "Rent"}
            </button>
          ))}
        </div>
        <label className="hidden w-36 shrink-0 md:block">
          <span className="sr-only">City</span>
          <select value={city} onChange={(e) => setCity(e.target.value)} className="field h-10">
            <option value="">All cities</option>
            {cityOptions.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Locality, project or builder</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            list="top-areas"
            placeholder="Search locality or project"
            className="field h-10 pl-10"
          />
          <datalist id="top-areas">
            {areaNames.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </label>
        <label className="hidden w-36 shrink-0 lg:block">
          <span className="sr-only">Property type</span>
          <select value={type} onChange={(e) => setType(e.target.value)} className="field h-10">
            <option value="">All types</option>
            {types.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className="hidden w-36 shrink-0 lg:block">
          <span className="sr-only">Budget</span>
          <select value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="field h-10">
            <option value="">Any budget</option>
            {prices.map((p) => (
              <option key={p} value={p}>
                Up to {shortMoney(p)}
                {mode === "rent" ? "/mo" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="hidden w-28 shrink-0 xl:block">
          <span className="sr-only">Bedrooms</span>
          <select value={beds} onChange={(e) => setBeds(e.target.value)} className="field h-10">
            <option value="">BHK</option>
            {bedOptions.map((b) => (
              <option key={b} value={b}>
                {b}+ BHK
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn btn-gold h-10 shrink-0 px-5">
          <Search className="size-4" /> <span className="hidden sm:inline">Search</span>
          <span className="sr-only sm:hidden">Search</span>
        </button>
      </form>
    </div>
  );
}
