import { properties } from "@/data/properties";
import { areas, cities } from "@/data/areas";
import { categoryTypes, has3DTour, type Category } from "./format";
import type { Property, PropertyType } from "./types";

export type SearchFilters = {
  purpose?: "sale" | "rent";
  category?: Category;
  city?: string;
  type?: PropertyType;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  beds?: number;
  baths?: number;
  status?: "ready" | "off-plan";
  tour?: boolean;
  sort?: "newest" | "price-asc" | "price-desc" | "size";
};

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v) || undefined;
const num = (v: string | string[] | undefined) => {
  const n = Number(one(v));
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

/** Turn URL search params into typed filters, ignoring anything invalid. */
export function parseFilters(params: RawParams): SearchFilters {
  const purpose = one(params.purpose);
  const category = one(params.category);
  const type = one(params.type);
  const status = one(params.status);
  const sort = one(params.sort);
  const city = one(params.city);
  return {
    city: city && cities.some((c) => c.slug === city) ? city : undefined,
    purpose: purpose === "sale" || purpose === "rent" ? purpose : undefined,
    category:
      category === "residential" ||
      category === "commercial" ||
      category === "land"
        ? category
        : undefined,
    type:
      type &&
      Object.values(categoryTypes)
        .flat()
        .includes(type as PropertyType)
        ? (type as PropertyType)
        : undefined,
    q: one(params.q)?.trim() || undefined,
    minPrice: num(params.minPrice),
    maxPrice: num(params.maxPrice),
    beds: num(params.beds),
    baths: num(params.baths),
    status: status === "ready" || status === "off-plan" ? status : undefined,
    tour: one(params.tour) === "3d" || undefined,
    sort:
      sort === "price-asc" ||
      sort === "price-desc" ||
      sort === "size" ||
      sort === "newest"
        ? sort
        : undefined,
  };
}

function matchesText(p: Property, q: string) {
  const needle = q.toLowerCase();
  const area = areas.find((a) => a.slug === p.area);
  const cityName = cities.find((c) => c.slug === area?.city)?.name ?? "";
  return [
    p.title,
    p.address,
    area?.name ?? "",
    cityName,
    p.area,
    p.type,
    p.builder ?? "",
  ].some((s) => s.toLowerCase().includes(needle));
}

export function searchProperties(
  f: SearchFilters,
  list: Property[] = properties,
) {
  const results = list.filter((p) => {
    if (f.purpose && p.purpose !== f.purpose) return false;
    if (f.category && !categoryTypes[f.category].includes(p.type)) return false;
    if (f.type && p.type !== f.type) return false;
    if (f.city && areas.find((a) => a.slug === p.area)?.city !== f.city)
      return false;
    if (f.status && p.status !== f.status) return false;
    if (f.q && !matchesText(p, f.q)) return false;
    if (f.minPrice && p.price < f.minPrice) return false;
    if (f.maxPrice && p.price > f.maxPrice) return false;
    if (f.beds && p.beds < f.beds) return false;
    if (f.baths && p.baths < f.baths) return false;
    if (f.tour && !has3DTour(p)) return false;
    return true;
  });

  const sort = f.sort ?? "newest";
  return results.sort((a, b) => {
    if (sort === "price-asc") return a.price - b.price;
    if (sort === "price-desc") return b.price - a.price;
    if (sort === "size") return b.sqft - a.sqft;
    return b.listedOn.localeCompare(a.listedOn);
  });
}

export function similarProperties(p: Property, count = 3) {
  return properties
    .filter((o) => o.slug !== p.slug)
    .map((o) => ({
      o,
      score:
        (o.type === p.type ? 3 : 0) +
        (o.purpose === p.purpose ? 2 : 0) +
        (o.area === p.area ? 2 : 0) -
        Math.abs(Math.log(o.price / p.price)),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((x) => x.o);
}
