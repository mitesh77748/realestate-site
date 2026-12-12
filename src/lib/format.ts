import { site } from "./site";
import type { Property, PropertyType } from "./types";

const money = new Intl.NumberFormat(site.locale, {
  style: "currency",
  currency: site.currency,
  maximumFractionDigits: 0,
});

/** Full rupee amount with Indian grouping: "₹4,25,00,000". */
export function formatMoney(n: number) {
  return money.format(n);
}

const trim = (n: number) => n.toFixed(2).replace(/\.?0+$/, "");

/** Short rupee amount the way Indian buyers read it: "₹4.25 Cr", "₹85 L", "₹45,000". */
export function formatCompactMoney(n: number) {
  if (n >= 1e7) return `₹${trim(n / 1e7)} Cr`;
  if (n >= 1e5) return `₹${trim(n / 1e5)} L`;
  return formatMoney(n);
}

export function formatNumber(n: number) {
  return new Intl.NumberFormat(site.locale).format(n);
}

/** "₹4.25 Cr", "₹45,000 /month" or "From ₹1.2 Cr". */
export function formatPrice(p: Pick<Property, "price" | "purpose" | "status">) {
  const base = formatCompactMoney(p.price);
  if (p.purpose === "rent") return `${base} /month`;
  if (p.status === "off-plan") return `From ${base}`;
  return base;
}

/** "3 BHK", "Studio". */
export function bhk(beds: number) {
  return beds === 0 ? "Studio" : `${beds} BHK`;
}

export const statusLabels = {
  ready: "Ready to move",
  "off-plan": "Under construction",
} as const;

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat(site.locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${iso}T12:00:00`));
}

export const typeLabels: Record<PropertyType, string> = {
  villa: "Villa",
  house: "Independent House",
  townhouse: "Row House",
  apartment: "Apartment",
  penthouse: "Penthouse",
  office: "Office Space",
  retail: "Shop / Showroom",
  warehouse: "Warehouse",
  land: "Plot",
};

export const typePlurals: Record<PropertyType, string> = {
  villa: "Villas",
  house: "Independent houses",
  townhouse: "Row houses",
  apartment: "Apartments",
  penthouse: "Penthouses",
  office: "Office spaces",
  retail: "Shops & showrooms",
  warehouse: "Warehouses",
  land: "Plots",
};

export type Category = "residential" | "commercial" | "land";

export const categoryTypes: Record<Category, PropertyType[]> = {
  residential: ["villa", "house", "townhouse", "apartment", "penthouse"],
  commercial: ["office", "retail", "warehouse"],
  land: ["land"],
};

export function categoryOf(type: PropertyType): Category {
  if (categoryTypes.commercial.includes(type)) return "commercial";
  if (type === "land") return "land";
  return "residential";
}

export function sqftToSqm(sqft: number) {
  return Math.round(sqft * 0.092903);
}

/** Square yards ("gaj"), common for plots in NCR and Hyderabad. */
export function sqYards(sqft: number) {
  return Math.round(sqft / 9);
}

export function acres(sqft: number) {
  return (sqft / 43560).toFixed(2).replace(/\.?0+$/, "");
}

/** True when the listing can be explored in the 3D tour. */
export function has3DTour(
  p: Pick<Property, "floorPlan" | "land" | "matterportId">,
) {
  return Boolean(p.floorPlan || p.land || p.matterportId);
}
