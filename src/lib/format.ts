import { site } from "./site";
import type { Property, PropertyType } from "./types";

const money = new Intl.NumberFormat(site.locale, {
  style: "currency",
  currency: site.currency,
  maximumFractionDigits: 0,
});

const compactMoney = new Intl.NumberFormat(site.locale, {
  style: "currency",
  currency: site.currency,
  notation: "compact",
  maximumFractionDigits: 2,
});

export function formatMoney(n: number) {
  return money.format(n);
}

export function formatCompactMoney(n: number) {
  return compactMoney.format(n);
}

export function formatNumber(n: number) {
  return new Intl.NumberFormat(site.locale).format(n);
}

/** "$4,250,000", "$4,200 /month" or "From $890,000". */
export function formatPrice(p: Pick<Property, "price" | "purpose" | "status">) {
  const base = formatMoney(p.price);
  if (p.purpose === "rent") return `${base} /month`;
  if (p.status === "off-plan") return `From ${base}`;
  return base;
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat(site.locale, { day: "numeric", month: "short", year: "numeric" }).format(
    new Date(`${iso}T12:00:00`),
  );
}

export const typeLabels: Record<PropertyType, string> = {
  villa: "Villa",
  house: "House",
  townhouse: "Townhouse",
  apartment: "Apartment",
  penthouse: "Penthouse",
  office: "Office",
  retail: "Retail",
  warehouse: "Warehouse",
  land: "Land",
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

export function acres(sqft: number) {
  return (sqft / 43560).toFixed(2).replace(/\.?0+$/, "");
}

/** True when the listing can be explored in the 3D tour. */
export function has3DTour(p: Pick<Property, "floorPlan" | "land" | "matterportId">) {
  return Boolean(p.floorPlan || p.land || p.matterportId);
}
