/** Shared option lists for search forms. Safe to import from client components. */

export const salePriceSteps = [250000, 500000, 750000, 1000000, 1500000, 2000000, 3000000, 5000000, 10000000];
export const rentPriceSteps = [1500, 2500, 3500, 5000, 7500, 10000, 15000, 25000];
export const bedOptions = [1, 2, 3, 4, 5];

export const typeOptions = [
  { value: "villa", label: "Villa", category: "residential" },
  { value: "house", label: "House", category: "residential" },
  { value: "townhouse", label: "Townhouse", category: "residential" },
  { value: "apartment", label: "Apartment", category: "residential" },
  { value: "penthouse", label: "Penthouse", category: "residential" },
  { value: "office", label: "Office", category: "commercial" },
  { value: "retail", label: "Retail", category: "commercial" },
  { value: "warehouse", label: "Warehouse", category: "commercial" },
  { value: "land", label: "Land", category: "land" },
] as const;

type FilterValues = Record<string, string | number | boolean | undefined>;

/** Turn a filters object into a query string, dropping empty values. */
export function toQuery(values: FilterValues) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === "" || value === false) continue;
    params.set(key, value === true ? (key === "tour" ? "3d" : "1") : String(value));
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

export function shortMoney(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`;
  return `$${n}`;
}
