import { Bath, BedDouble, Car, LandPlot, Ruler } from "lucide-react";
import { bhk, formatNumber, sqYards } from "@/lib/format";
import type { Property } from "@/lib/types";

/** Beds · baths · size row. Adapts for land and commercial listings. */
export function PropertyFacts({
  p,
  size = "sm",
}: {
  p: Property;
  size?: "sm" | "lg";
}) {
  const icon = size === "lg" ? "size-5 text-gold" : "size-4 text-gold";
  const text = size === "lg" ? "text-base" : "text-sm";
  const items: { icon: React.ReactNode; label: string }[] = [];

  if (p.type === "land") {
    items.push({
      icon: <LandPlot className={icon} />,
      label: `${formatNumber(p.sqft)} sq ft`,
    });
    items.push({
      icon: <Ruler className={icon} />,
      label: `${formatNumber(sqYards(p.sqft))} sq yd`,
    });
  } else {
    if (p.beds > 0)
      items.push({ icon: <BedDouble className={icon} />, label: bhk(p.beds) });
    if (p.baths > 0)
      items.push({
        icon: <Bath className={icon} />,
        label: `${p.baths} ${p.baths === 1 ? "bath" : "baths"}`,
      });
    items.push({
      icon: <Ruler className={icon} />,
      label: `${formatNumber(p.sqft)} sq ft${p.superArea ? " carpet" : ""}`,
    });
    if (size === "lg" && p.parking)
      items.push({
        icon: <Car className={icon} />,
        label: `${p.parking} parking`,
      });
  }

  return (
    <ul
      className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 ${text} text-ink/80`}
    >
      {items.map((it) => (
        <li key={it.label} className="inline-flex items-center gap-1.5">
          {it.icon}
          {it.label}
        </li>
      ))}
    </ul>
  );
}
