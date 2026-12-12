import { areas } from "@/data/areas";
import { MARKET_YEAR, hubs, market } from "@/data/market";
import { properties } from "@/data/properties";
import type { PropertyType } from "./types";

export type ValuationInput = {
  area: string;
  type: PropertyType;
  sqft: number;
  beds: number;
  /** Floor number; 0 = ground. */
  floor: number;
  /** Age of the building in years. */
  age: number;
  facing?: string;
  furnishing?: "Unfurnished" | "Semi-furnished" | "Fully furnished";
  parking?: number;
};

const typeFactor: Record<PropertyType, number> = {
  apartment: 1,
  penthouse: 1.25,
  villa: 1.15,
  house: 1.05,
  townhouse: 1,
  office: 1.1,
  retail: 1.4,
  warehouse: 0.6,
  land: 0.7,
};

/**
 * A quick price estimate from the locality's typical rate, adjusted for type, size, floor, age,
 * facing, furnishing and parking. Returns a range and the reasons, so it can be explained.
 */
export function estimate(v: ValuationInput) {
  const m = market[v.area];
  if (!m || v.sqft <= 0) return undefined;
  const why: { label: string; pct: number }[] = [];
  const add = (label: string, pct: number) => pct && why.push({ label, pct });
  add(
    `${v.type === "apartment" ? "Apartment" : v.type[0].toUpperCase() + v.type.slice(1)} compared with a standard flat`,
    Math.round((typeFactor[v.type] - 1) * 100),
  );
  if (v.sqft < 600) add("Smaller homes sell at a higher rate per sq ft", 6);
  if (v.sqft > 2500) add("Large homes sell at a lower rate per sq ft", -6);
  if (["apartment", "penthouse", "office"].includes(v.type)) {
    if (v.floor >= 15) add("High floor with better views and light", 5);
    else if (v.floor <= 1) add("Ground or first floor", -4);
  }
  if (v.age <= 2) add("New building", 5);
  else if (v.age >= 20) add("Older building (20+ years)", -15);
  else if (v.age >= 10) add("Building 10–20 years old", -7);
  if (v.facing === "East" || v.facing === "North-East" || v.facing === "North")
    add(`${v.facing}-facing, preferred by many buyers`, 3);
  if (v.furnishing === "Fully furnished") add("Fully furnished", 4);
  if (v.furnishing === "Semi-furnished") add("Semi-furnished", 2);
  if ((v.parking ?? 0) >= 2) add("Two or more car parks", 2);
  const factor = why.reduce((f, w) => f * (1 + w.pct / 100), 1);
  const rate = Math.round(m.rate * factor);
  const mid = rate * v.sqft;
  const round = (n: number) => Math.round(n / 100000) * 100000;
  const comparables = properties
    .filter((p) => p.area === v.area && p.purpose === "sale")
    .map((p) => ({
      slug: p.slug,
      title: p.title,
      price: p.price,
      sqft: p.sqft,
      rate: Math.round(p.price / p.sqft),
    }))
    .slice(0, 3);
  return {
    low: round(mid * 0.92),
    mid: round(mid),
    high: round(mid * 1.08),
    rate,
    baseRate: m.rate,
    rent: Math.round((m.rent * v.sqft * factor) / 500) * 500,
    growth: m.growth,
    why,
    comparables,
  };
}

/** Value after some years at the locality's yearly growth. */
export const grownValue = (value: number, area: string, years: number) =>
  Math.round(value * Math.pow(1 + (market[area]?.growth ?? 5) / 100, years));

/** Yearly price-per-sq-ft trend for the last 5 years, worked back from today's rate. */
export function priceTrend(area: string) {
  const m = market[area];
  if (!m) return [];
  return Array.from({ length: 6 }, (_, i) => ({
    year: MARKET_YEAR - 5 + i,
    rate: Math.round(m.rate / Math.pow(1 + m.growth / 100, 5 - i)),
  }));
}

function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371,
    rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad,
    dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Rough travel times to the city's main hubs: road distance about 1.35× the straight line. */
export function commutes(areaSlug: string, city: string) {
  const a = areas.find((x) => x.slug === areaSlug);
  if (!a) return [];
  return (hubs[city] ?? []).map((h) => {
    const road = km(a, h) * 1.35;
    return {
      hub: h.name,
      km: Math.round(road),
      car: Math.max(5, Math.round((road / 24) * 60 + 5)),
      transit: Math.max(10, Math.round((road / 20) * 60 + 15)),
    };
  });
}

export const scoreLabels = {
  connectivity: "Connectivity",
  schools: "Schools",
  healthcare: "Hospitals",
  green: "Parks & greenery",
  shopping: "Shopping & dining",
  safety: "Safety",
} as const;
