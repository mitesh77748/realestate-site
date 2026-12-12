import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { CompareTable, type CompareRow } from "@/components/CompareTable";
import { minDownPct, monthlyPayment } from "@/lib/loan";
import { properties } from "@/data/properties";
import { cityOf, getArea } from "@/data/areas";
import {
  bhk,
  formatCompactMoney,
  formatMoney,
  formatNumber,
  formatPrice,
  has3DTour,
  typeLabels,
} from "@/lib/format";
import type { Property } from "@/lib/types";

export const metadata: Metadata = {
  title: "Compare properties",
  robots: { index: false },
};

const perSqft = (p: Property) => Math.round(p.price / Math.max(1, p.sqft));
const emi = (p: Property) =>
  Math.round(
    monthlyPayment(p.price * (1 - minDownPct(p.price) / 100), 8.5, 20),
  );

/** label, value, optional number and which way is better */
const fields: [
  string,
  (p: Property) => string,
  ((p: Property) => number | undefined)?,
  ("low" | "high")?,
][] = [
  [
    "Price",
    (p) => formatPrice(p),
    (p) => (p.purpose === "sale" ? p.price : undefined),
    "low",
  ],
  [
    "Price per sq ft",
    (p) => (p.purpose === "sale" ? `${formatMoney(perSqft(p))}` : "–"),
    (p) => (p.purpose === "sale" ? perSqft(p) : undefined),
    "low",
  ],
  ["Type", (p) => typeLabels[p.type]],
  [
    "Locality",
    (p) => `${getArea(p.area)?.name ?? ""}, ${cityOf(p.area)?.name ?? ""}`,
  ],
  [
    "Bedrooms",
    (p) =>
      p.type === "land" ||
      p.type === "office" ||
      p.type === "retail" ||
      p.type === "warehouse"
        ? "–"
        : bhk(p.beds),
    (p) => p.beds,
    "high",
  ],
  [
    "Bathrooms",
    (p) => (p.baths ? String(p.baths) : "–"),
    (p) => p.baths || undefined,
    "high",
  ],
  [
    "Carpet area",
    (p) => `${formatNumber(p.sqft)} sq ft`,
    (p) => p.sqft,
    "high",
  ],
  [
    "Super built-up",
    (p) => (p.superArea ? `${formatNumber(p.superArea)} sq ft` : "–"),
  ],
  ["Floor", (p) => p.floor ?? "–"],
  ["Facing", (p) => p.facing ?? "–"],
  ["Furnishing", (p) => p.furnishing ?? "–"],
  [
    "Possession",
    (p) =>
      p.possession ??
      (p.status === "ready" ? "Ready to move" : "Under construction"),
  ],
  [
    "Maintenance",
    (p) => (p.maintenance ? `${formatMoney(p.maintenance)} /month` : "–"),
    (p) => p.maintenance,
    "low",
  ],
  [
    "Car parks",
    (p) => (p.parking ? String(p.parking) : "–"),
    (p) => p.parking,
    "high",
  ],
  [
    "Estimated EMI",
    (p) =>
      p.purpose === "sale" ? `${formatCompactMoney(emi(p))} /month` : "–",
    (p) => (p.purpose === "sale" ? emi(p) : undefined),
    "low",
  ],
  ["3D tour", (p) => (has3DTour(p) ? "Yes" : "No")],
  ["RERA", (p) => p.rera ?? "–"],
  ["Builder", (p) => p.builder ?? "–"],
];

export default function ComparePage() {
  const rows: CompareRow[] = fields.map(([label, text, num, better]) => ({
    label,
    values: Object.fromEntries(properties.map((p) => [p.slug, text(p)])),
    nums: num
      ? Object.fromEntries(
          properties.flatMap((p) => {
            const n = num(p);
            return n === undefined ? [] : [[p.slug, n]];
          }),
        )
      : undefined,
    better,
  }));
  const homes = properties.map((p) => ({
    slug: p.slug,
    title: p.title,
    image: p.images[0],
    price: formatPrice(p),
  }));
  return (
    <>
      <PageHeader
        title="Compare properties"
        crumbs={[{ label: "Compare" }]}
        text="Up to 4 homes side by side: price per sq ft, sizes, possession, maintenance and EMI. EMI assumes the minimum down payment, 8.5% for 20 years."
      />
      <div className="container-x py-12">
        <CompareTable homes={homes} rows={rows} />
      </div>
    </>
  );
}
