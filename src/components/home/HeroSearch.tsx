"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";
import { bedOptions, rentPriceSteps, salePriceSteps, shortMoney, typeOptions } from "@/lib/filters";

const tabs = [
  { id: "buy", label: "Buy", params: { purpose: "sale" } },
  { id: "rent", label: "Rent", params: { purpose: "rent" } },
  { id: "projects", label: "New projects", params: { status: "off-plan" } },
  { id: "commercial", label: "Commercial", params: { category: "commercial" } },
] as const;

type TabId = (typeof tabs)[number]["id"];

export function HeroSearch({ areaNames }: { areaNames: string[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("buy");
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [beds, setBeds] = useState("");

  const prices = tab === "rent" ? rentPriceSteps : salePriceSteps;
  const types = typeOptions.filter((t) => (tab === "commercial" ? t.category === "commercial" : t.category !== "commercial"));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams(tabs.find((t) => t.id === tab)!.params);
    if (q.trim()) params.set("q", q.trim());
    if (type) params.set("type", type);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (beds) params.set("beds", beds);
    router.push(`/properties?${params.toString()}`);
  }

  return (
    <div className="w-full max-w-4xl">
      <div className="flex gap-1" role="tablist" aria-label="Search type">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => {
              setTab(t.id);
              setType("");
              setMaxPrice("");
            }}
            className={`rounded-t-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
              tab === t.id ? "bg-white text-ink" : "bg-white/15 text-white backdrop-blur hover:bg-white/25"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <form
        onSubmit={submit}
        className="grid gap-3 rounded-2xl rounded-tl-none bg-white p-3 shadow-lift sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_0.8fr_auto]"
      >
        <label className="relative sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Location</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            list="hero-areas"
            placeholder="Neighbourhood, address or keyword"
            className="field h-12 pl-10"
          />
          <datalist id="hero-areas">
            {areaNames.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </label>
        <label>
          <span className="sr-only">Property type</span>
          <select value={type} onChange={(e) => setType(e.target.value)} className="field h-12">
            <option value="">All types</option>
            {types.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Max price</span>
          <select value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="field h-12">
            <option value="">Any price</option>
            {prices.map((p) => (
              <option key={p} value={p}>
                Up to {shortMoney(p)}
                {tab === "rent" ? "/mo" : ""}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Bedrooms</span>
          <select
            value={beds}
            onChange={(e) => setBeds(e.target.value)}
            className="field h-12"
            disabled={tab === "commercial"}
          >
            <option value="">Beds</option>
            {bedOptions.map((b) => (
              <option key={b} value={b}>
                {b}+ beds
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn btn-gold h-12 px-7 sm:col-span-2 lg:col-span-1">
          <Search className="size-4" /> Search
        </button>
      </form>
    </div>
  );
}
