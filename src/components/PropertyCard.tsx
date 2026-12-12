import Image from "next/image";
import Link from "next/link";
import { Box, Images, MapPin } from "lucide-react";
import { getAgent } from "@/data/agents";
import { getArea } from "@/data/areas";
import { formatPrice, has3DTour, typeLabels } from "@/lib/format";
import type { Property } from "@/lib/types";
import { CompareButton } from "./CompareButton";
import { FavoriteButton } from "./FavoriteButton";
import { PropertyFacts } from "./PropertyFacts";

export function PropertyCard({
  p,
  priority = false,
}: {
  p: Property;
  priority?: boolean;
}) {
  const agent = getAgent(p.agent);
  const area = getArea(p.area);
  const href = `/properties/${p.slug}`;

  return (
    <article className="group card relative flex flex-col overflow-hidden transition-shadow duration-300 hover:shadow-lift">
      <div className="relative aspect-[4/3] overflow-hidden bg-sand">
        <Image
          src={p.images[0]}
          alt={`${p.title} – ${typeLabels[p.type]} in ${area?.name ?? ""}`}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
          priority={priority}
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-semibold text-white">
            {p.purpose === "rent" ? "For rent" : "For sale"}
          </span>
          {p.status === "off-plan" && (
            <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-ink">
              Possession {p.possession}
            </span>
          )}
          {has3DTour(p) && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[11px] font-semibold text-white">
              <Box className="size-3" /> 3D tour
            </span>
          )}
        </div>
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white">
          <Images className="size-3" /> {p.images.length}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <p className="text-xl font-bold tracking-tight">{formatPrice(p)}</p>
          <h3 className="mt-1 line-clamp-1 font-serif text-lg">
            <Link
              href={href}
              className="after:absolute after:inset-0 focus-visible:outline-none"
            >
              {p.title}
            </Link>
          </h3>
          <p className="mt-1 flex items-center gap-1 text-sm text-muted">
            <MapPin className="size-3.5 shrink-0" />
            <span className="line-clamp-1">{p.address}</span>
          </p>
        </div>
        <PropertyFacts p={p} />
        <div className="mt-auto flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
          <span className="inline-flex items-center gap-2">
            {agent && (
              <Image
                src={agent.photo}
                alt=""
                width={24}
                height={24}
                className="size-6 rounded-full object-cover"
              />
            )}
            {agent?.name}
          </span>
          <span className="font-semibold text-ink/70">
            {typeLabels[p.type]}
          </span>
        </div>
      </div>

      <FavoriteButton slug={p.slug} className="absolute top-3 right-3 z-10" />
      <CompareButton slug={p.slug} className="absolute top-14 right-3 z-10" />
    </article>
  );
}
