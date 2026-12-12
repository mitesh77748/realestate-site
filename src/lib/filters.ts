/** Shared option lists for search forms. Safe to import from client components. */

/** Budgets in rupees: 25 L … 20 Cr for sale, ₹15k … ₹5 L a month for rent. */
export const salePriceSteps = [
  2500000, 5000000, 7500000, 10000000, 15000000, 20000000, 30000000, 50000000,
  100000000, 200000000,
];
export const rentPriceSteps = [
  15000, 25000, 40000, 60000, 100000, 200000, 500000,
];
export const bedOptions = [1, 2, 3, 4, 5];

/** Cities in the search dropdowns (keep in sync with data/areas.ts). */
export const cityOptions = [
  { value: "mumbai", label: "Mumbai" },
  { value: "bengaluru", label: "Bengaluru" },
  { value: "pune", label: "Pune" },
  { value: "gurugram", label: "Gurugram" },
  { value: "hyderabad", label: "Hyderabad" },
  { value: "noida", label: "Noida" },
  { value: "chennai", label: "Chennai" },
] as const;

export const typeOptions = [
  { value: "villa", label: "Villa", category: "residential" },
  { value: "house", label: "Independent House", category: "residential" },
  { value: "townhouse", label: "Row House", category: "residential" },
  { value: "apartment", label: "Apartment", category: "residential" },
  { value: "penthouse", label: "Penthouse", category: "residential" },
  { value: "office", label: "Office Space", category: "commercial" },
  { value: "retail", label: "Shop / Showroom", category: "commercial" },
  { value: "warehouse", label: "Warehouse", category: "commercial" },
  { value: "land", label: "Plot", category: "land" },
] as const;

type FilterValues = Record<string, string | number | boolean | undefined>;

/** Turn a filters object into a query string, dropping empty values. */
export function toQuery(values: FilterValues) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === "" || value === false) continue;
    params.set(
      key,
      value === true ? (key === "tour" ? "3d" : "1") : String(value),
    );
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

const trim = (n: number) => n.toFixed(2).replace(/\.?0+$/, "");

/** Map pins and budget lists: "₹4.25 Cr", "₹85 L", "₹45K". */
export function shortMoney(n: number) {
  if (n >= 1e7) return `₹${trim(n / 1e7)} Cr`;
  if (n >= 1e5) return `₹${trim(n / 1e5)} L`;
  if (n >= 1e3) return `₹${Math.round(n / 1e3)}K`;
  return `₹${n}`;
}
