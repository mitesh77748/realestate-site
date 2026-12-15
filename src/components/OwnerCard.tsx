/* eslint-disable @next/next/no-img-element -- owner photos come from our own upload route */
import Link from "next/link";
import { BedDouble, Maximize2, UserRound } from "lucide-react";
import { getArea } from "@/data/areas";
import { formatCompactMoney, typeLabels } from "@/lib/format";
import { photoUrl, placeLine, type OwnerListing } from "@/lib/listing-types";

/** Card for a home posted by its owner (see /owners). */
export function OwnerCard({ l }: { l: OwnerListing }) {
  const area = getArea(l.area);
  return (
    <Link
      href={`/owners/${l.id}`}
      className="group card block overflow-hidden transition-shadow hover:shadow-lift"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-sand">
        {l.photos[0] && (
          <img
            src={photoUrl(l.photos[0])}
            alt={`${l.title} – ${typeLabels[l.type]} in ${area?.name ?? ""}`}
            loading="lazy"
            className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        )}
        <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold">
          {l.purpose === "rent" ? "For rent" : "For sale"}
        </span>
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-ink/80 px-2.5 py-1 text-[11px] font-medium text-white">
          <UserRound className="size-3" />{" "}
          {l.source === "team"
            ? l.launch
              ? "New launch"
              : "Aurelia listing"
            : "By owner"}
        </span>
      </div>
      <div className="p-5">
        <p className="text-lg font-bold">
          {formatCompactMoney(l.price)}
          {l.purpose === "rent" && (
            <span className="text-sm font-normal text-muted"> /month</span>
          )}
        </p>
        <p className="mt-1 line-clamp-1 font-serif text-lg">{l.title}</p>
        <p className="line-clamp-1 text-sm text-muted">
          {placeLine(l.address, area?.name)}
        </p>
        <div className="mt-3 flex gap-4 text-sm text-muted">
          {l.beds > 0 && (
            <span className="inline-flex items-center gap-1">
              <BedDouble className="size-4" />
              {l.beds} BHK
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Maximize2 className="size-4" />
            {l.sqft.toLocaleString("en-IN")} sq ft
          </span>
          <span>{typeLabels[l.type]}</span>
        </div>
      </div>
    </Link>
  );
}
