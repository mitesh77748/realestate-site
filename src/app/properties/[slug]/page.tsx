import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  Box,
  Check,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Star,
} from "lucide-react";
import { FavoriteButton } from "@/components/FavoriteButton";
import { CompareButton } from "@/components/CompareButton";
import { JsonLd } from "@/components/JsonLd";
import { FloorPlanDrawing } from "@/components/FloorPlanDrawing";
import { LeadForm } from "@/components/LeadForm";
import { HomeActions } from "@/components/HomeActions";
import { ListingsMap } from "@/components/listings/ListingsMap";
import { EmiCalculator } from "@/components/MortgageCalculator";
import { Gallery } from "@/components/property/Gallery";
import { PropertyCard } from "@/components/PropertyCard";
import { PropertyFacts } from "@/components/PropertyFacts";
import { ShareButton } from "@/components/ShareButton";
import { TourSection } from "@/components/tour/TourSection";
import { BuildingRender } from "@/components/property/BuildingRender";
import { renderFor } from "@/lib/renders";
import { getAgent } from "@/data/agents";
import { cityOf, getArea } from "@/data/areas";
import { getProperty, properties } from "@/data/properties";
import { site } from "@/lib/site";
import type { Property } from "@/lib/types";
import { shortMoney } from "@/lib/filters";
import {
  formatCompactMoney,
  formatDate,
  formatMoney,
  formatNumber,
  formatPrice,
  has3DTour,
  sqftToSqm,
  sqYards,
  statusLabels,
  typeLabels,
} from "@/lib/format";
import { panoTourFor } from "@/lib/panoramas";
import { tourStyleOf } from "@/lib/tour-for";
import { walkSpecFor } from "@/lib/walk-spec";
import { furnishIncludes, furnishLabels, viewLabels } from "@/lib/tour-style";
import { similarProperties } from "@/lib/search";

export function generateStaticParams() {
  return properties.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/properties/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = getProperty(slug);
  if (!p) return { title: "Property not found" };
  return {
    title: `${p.title} – ${formatPrice(p)}`,
    description: p.summary,
    alternates: { canonical: `/properties/${p.slug}` },
    openGraph: {
      title: p.title,
      description: p.summary,
      images: [`${p.images[0]}?auto=format&fit=crop&w=1200&q=75`],
    },
  };
}

const schemaType: Record<Property["type"], string> = {
  villa: "SingleFamilyResidence",
  house: "SingleFamilyResidence",
  townhouse: "House",
  apartment: "Apartment",
  penthouse: "Apartment",
  office: "Place",
  retail: "Place",
  warehouse: "Place",
  land: "Place",
};

/** schema.org RealEstateListing, so search engines can show price, size and location. */
function listingJsonLd(p: Property) {
  const city = cityOf(p.area);
  const pin = p.address.match(/\b\d{6}\b/)?.[0];
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: p.title,
    description: p.summary,
    url: `${site.url}/properties/${p.slug}`,
    datePosted: p.listedOn,
    image: p.images
      .slice(0, 3)
      .map((i) => `${i}?auto=format&fit=crop&w=1200&q=75`),
    offers: {
      "@type": "Offer",
      price: p.price,
      priceCurrency: "INR",
      businessFunction:
        p.purpose === "rent"
          ? "http://purl.org/goodrelations/v1#LeaseOut"
          : "http://purl.org/goodrelations/v1#Sell",
      availability: "https://schema.org/InStock",
    },
    about: {
      "@type": schemaType[p.type],
      ...(p.beds ? { numberOfBedrooms: p.beds, numberOfRooms: p.beds } : {}),
      ...(p.baths ? { numberOfBathroomsTotal: p.baths } : {}),
      floorSize: {
        "@type": "QuantitativeValue",
        value: p.sqft,
        unitCode: "FTK",
      },
      address: {
        "@type": "PostalAddress",
        streetAddress: p.address,
        addressLocality: city?.name,
        addressRegion: city?.state,
        ...(pin ? { postalCode: pin } : {}),
        addressCountry: "IN",
      },
      geo: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lng },
    },
  };
}

export default async function PropertyPage({
  params,
}: PageProps<"/properties/[slug]">) {
  const { slug } = await params;
  const p = getProperty(slug);
  if (!p) notFound();

  const agent = getAgent(p.agent);
  const area = getArea(p.area);
  const city = cityOf(p.area);
  const similar = similarProperties(p);
  const pano = panoTourFor(p);
  const style = p.floorPlan && !p.land ? tourStyleOf(p) : undefined;
  const walk = p.matterportId ? undefined : walkSpecFor(p, style ?? (p.land ? undefined : tourStyleOf(p)));
  const render = renderFor(p.slug);
  const tour = has3DTour(p) || Boolean(pano) || Boolean(walk);
  const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0]}`;
  const whatsapp = agent
    ? `https://wa.me/${agent.whatsapp}?text=${encodeURIComponent(`Hi ${agent.name.split(" ")[0]}, I'm interested in ${p.title} (${p.address}).`)}`
    : undefined;

  const facts: [string, string][] = [
    ["Type", typeLabels[p.type]],
    ["Listing", p.purpose === "rent" ? "For rent" : "For sale"],
    [
      "Status",
      p.possession && p.status === "off-plan"
        ? `Under construction · possession ${p.possession}`
        : statusLabels[p.status],
    ],
  ];
  if (p.type === "land") {
    facts.push([
      "Plot area",
      `${formatNumber(p.sqft)} sq ft · ${formatNumber(sqYards(p.sqft))} sq yd · ${formatNumber(sqftToSqm(p.sqft))} m²`,
    ]);
  } else {
    facts.push([
      "Carpet area",
      `${formatNumber(p.sqft)} sq ft · ${formatNumber(sqftToSqm(p.sqft))} m²`,
    ]);
    if (p.superArea)
      facts.push(["Super built-up area", `${formatNumber(p.superArea)} sq ft`]);
  }
  if (p.purpose === "sale")
    facts.push([
      p.type === "land" ? "Price per sq ft" : "Price per sq ft (carpet)",
      formatMoney(Math.round(p.price / p.sqft)),
    ]);
  if (p.floor) facts.push(["Floor", p.floor]);
  if (p.facing) facts.push(["Facing", p.facing]);
  if (p.furnishing) facts.push(["Furnishing", p.furnishing]);
  if (p.parking) facts.push(["Car parking", `${p.parking} covered`]);
  if (p.maintenance)
    facts.push(["Maintenance", `${formatMoney(p.maintenance)} /month`]);
  if (p.deposit)
    facts.push(["Security deposit", formatCompactMoney(p.deposit)]);
  if (p.builder) facts.push(["Builder", p.builder]);
  if (p.yearBuilt) facts.push(["Year built", String(p.yearBuilt)]);
  if (p.land) facts.push(["Approval", p.land.zoning]);
  facts.push(["Posted on", formatDate(p.listedOn)]);

  return (
    <article className="pb-24 lg:pb-0">
      <JsonLd data={listingJsonLd(p)} />
      {/* Breadcrumb */}
      <div className="container-x pt-6 text-xs text-muted">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>{" "}
        /{" "}
        <Link
          href={`/properties?purpose=${p.purpose}`}
          className="hover:text-ink"
        >
          {p.purpose === "rent" ? "For rent" : "For sale"}
        </Link>{" "}
        / <span className="text-ink">{p.title}</span>
      </div>

      {/* Title */}
      <header className="container-x flex flex-col gap-4 py-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-3 flex flex-wrap gap-2">
            <span className="chip">{typeLabels[p.type]}</span>
            <span className="chip">
              {p.purpose === "rent" ? "For rent" : "For sale"}
            </span>
            {p.status === "off-plan" && (
              <span className="chip border-gold text-gold-dark">
                Under construction · {p.possession}
              </span>
            )}
            {p.status === "ready" &&
              p.purpose === "sale" &&
              p.type !== "land" && <span className="chip">Ready to move</span>}
            {p.rera && (
              <span className="chip border-success/40 text-success">
                <ShieldCheck className="size-3.5" /> RERA registered
              </span>
            )}
            {tour && (
              <span className="chip border-gold bg-gold text-white">
                <Box className="size-3.5" /> 3D tour
              </span>
            )}
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl">
            {p.title}
          </h1>
          <p className="mt-2 flex items-center gap-1.5 text-muted">
            <MapPin className="size-4" /> {p.address}
            {city && <span>· {city.name}</span>}
          </p>
        </div>
        <div className="flex items-center gap-3 md:flex-col md:items-end">
          <div className="md:text-right">
            <p className="text-3xl font-bold tracking-tight">
              {formatPrice(p)}
            </p>
            {p.purpose === "sale" && (
              <p className="text-sm text-muted">
                {formatMoney(Math.round(p.price / p.sqft))} per sq ft
                {p.type !== "land" && " (carpet)"}
              </p>
            )}
            {p.purpose === "rent" && p.deposit && (
              <p className="text-sm text-muted">
                Deposit {formatCompactMoney(p.deposit)}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="#enquire" className="btn btn-gold">
              Enquire about this home
            </a>
            <ShareButton title={p.title} />
            <CompareButton
              slug={p.slug}
              withLabel
              className="border border-line"
            />
            <FavoriteButton slug={p.slug} className="border border-line" />
          </div>
        </div>
      </header>

      <div className="container-x">
        <Gallery
          images={p.images}
          title={p.title}
          has3D={tour}
          hasPlan={Boolean(p.floorPlan)}
        />
      </div>

      {render && <BuildingRender src={render} title={p.title} land={Boolean(p.land)} />}

      {/* 3D tour */}
      {tour && (
        <section id="tour" className="container-x scroll-mt-28 pt-14">
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">
                {pano
                  ? "Virtual tour · 360° photos & 3D"
                  : p.land || p.matterportId
                    ? "Interactive 3D tour"
                    : "Interactive 3D walkthrough"}
              </p>
              <h2 className="h-section mt-2">
                {p.land ? "Explore the plot in 3D" : p.matterportId ? "Walk through every room" : "Walk through in 3D"}
              </h2>
            </div>
            <p className="max-w-md text-sm text-muted">
              {p.land
                ? "See the plot boundaries, the buildable area and road access from any angle."
                : p.matterportId
                  ? "A 3D scan of this home: walk room to room at eye level."
                  : pano
                    ? "Look around real 360° photos room by room, walk through this home's own layout in 3D, or see its building from outside."
                    : "Walk room by room through this listing's own layout and finishes, or switch to Outside to see the building it is in."}
            </p>
          </div>
          {style && (
            <div className="mb-4 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-cream px-3 py-1.5">
                <b>{furnishLabels[style.furnishing]}</b>
                {style.listed ? "" : " (assumed)"}: {furnishIncludes[style.furnishing]}
              </span>
              {p.floorPlan?.setting === "apartment" && style.view !== "garden" && style.storey > 0 && (
                <span className="rounded-full bg-cream px-3 py-1.5">
                  {viewLabels[style.view][0].toUpperCase() + viewLabels[style.view].slice(1)} from the {ordinal(style.storey)} floor
                </span>
              )}
              <span className="rounded-full bg-cream px-3 py-1.5">
                {style.floor === "marble" ? "Marble" : style.floor === "wood" ? "Wooden" : "Vitrified tile"} flooring
                {style.ac === "vrv" ? " · VRV air-conditioning" : style.ac === "split" ? " · split ACs" : ""}
              </span>
            </div>
          )}
          <TourSection
            plan={p.floorPlan}
            land={p.land}
            title={p.title}
            poster={p.images[1] ?? p.images[0]}
            matterportId={p.matterportId}
            pano={pano}
            style={style}
            walk={walk}
          />
        </section>
      )}

      <div className="container-x grid gap-12 pt-14 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* Main column */}
        <div className="space-y-14">
          <section>
            <div className="card p-6">
              <PropertyFacts p={p} size="lg" />
              {p.rera && (
                <p className="mt-4 flex items-start gap-2 rounded-xl bg-cream px-4 py-3 text-sm">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />
                  <span>
                    RERA registration no. <strong>{p.rera}</strong>. Always
                    verify the number on your state&apos;s RERA website before
                    you pay a booking amount.
                  </span>
                </p>
              )}
              <dl className="mt-6 grid gap-x-8 gap-y-4 border-t border-line pt-6 sm:grid-cols-2">
                {facts.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 text-sm">
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-right font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          {p.paymentPlan && (
            <section>
              <h2 className="h-section text-2xl sm:text-3xl">Payment plan</h2>
              <p className="mt-2 text-muted">
                Construction-linked plan by {p.paymentPlan.developer} ·
                Possession {p.paymentPlan.handover}
              </p>
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                {[
                  ["On booking", p.paymentPlan.onBooking],
                  ["Linked to construction", p.paymentPlan.duringConstruction],
                  ["On possession", p.paymentPlan.onHandover],
                ].map(([label, pct]) => (
                  <div key={label as string} className="card p-5">
                    <p className="font-serif text-4xl text-gold-dark">{pct}%</p>
                    <p className="mt-1 font-semibold">{label}</p>
                    <p className="text-sm text-muted">
                      {formatCompactMoney(
                        Math.round((p.price * (pct as number)) / 100),
                      )}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="h-section text-2xl sm:text-3xl">
              About this property
            </h2>
            <p className="mt-4 text-lg leading-relaxed">{p.summary}</p>
            <div className="mt-4 space-y-4 leading-relaxed text-ink/80">
              {p.description.map((d, i) => (
                <p key={i}>{d}</p>
              ))}
            </div>
          </section>

          <section className="grid gap-8 sm:grid-cols-2">
            <div>
              <h3 className="mb-4 font-serif text-xl">Key features</h3>
              <ul className="space-y-2.5">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2.5 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-gold" /> {f}
                  </li>
                ))}
              </ul>
            </div>
            {p.amenities.length > 0 && (
              <div>
                <h3 className="mb-4 font-serif text-xl">Amenities</h3>
                <ul className="flex flex-wrap gap-2">
                  {p.amenities.map((a) => (
                    <li key={a} className="chip">
                      {a}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {p.floorPlan && (
            <section id="floorplan" className="scroll-mt-28">
              <h2 className="h-section text-2xl sm:text-3xl">Floor plan</h2>
              <p className="mt-2 mb-5 text-sm text-muted">
                Room sizes are approximate. Walls, doors and windows match the
                3D tour.
              </p>
              <FloorPlanDrawing plan={p.floorPlan} />
            </section>
          )}

          <section id="location" className="scroll-mt-28">
            <h2 className="h-section text-2xl sm:text-3xl">Location</h2>
            <p className="mt-2 mb-5 flex items-center gap-1.5 text-sm text-muted">
              <MapPin className="size-4" /> {p.address}
              {area && ` · ${area.name}: ${area.tagline}`}
            </p>
            <ListingsMap
              center={{ lat: p.lat, lng: p.lng }}
              zoom={14}
              className="h-[360px]"
              items={[
                {
                  slug: p.slug,
                  title: p.title,
                  priceLabel: formatPrice(p),
                  pinLabel:
                    shortMoney(p.price) + (p.purpose === "rent" ? "/mo" : ""),
                  address: p.address,
                  image: p.images[0],
                  lat: p.lat,
                  lng: p.lng,
                },
              ]}
            />
          </section>

          {p.purpose === "sale" && (
            <section>
              <h2 className="h-section text-2xl sm:text-3xl">
                Home loan EMI calculator
              </h2>
              <p className="mt-2 mb-5 text-sm text-muted">
                See what your monthly EMI could look like.
              </p>
              <EmiCalculator initialPrice={p.price} />
            </section>
          )}
        </div>

        {/* Agent & enquiry */}
        <aside id="enquire" className="scroll-mt-28">
          <div className="card space-y-5 p-6 lg:sticky lg:top-32">
            {agent && (
              <div className="flex items-center gap-4">
                <Image
                  src={agent.photo}
                  alt={agent.name}
                  width={64}
                  height={64}
                  className="size-16 rounded-full object-cover"
                />
                <div>
                  <Link
                    href={`/agents/${agent.slug}`}
                    className="font-semibold hover:text-gold-dark"
                  >
                    {agent.name}
                  </Link>
                  <p className="text-xs text-muted">{agent.title}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs font-semibold">
                    <Star className="size-3.5 fill-gold text-gold" />{" "}
                    {agent.rating.toFixed(1)}
                    <span className="font-normal text-muted">
                      · {agent.dealsClosed} deals
                    </span>
                    <BadgeCheck className="size-3.5 text-success" />
                  </p>
                </div>
              </div>
            )}
            {agent && (
              <div className="grid grid-cols-3 gap-2">
                <a
                  href={`tel:${agent.phone.replace(/[^+\d]/g, "")}`}
                  className="btn btn-outline flex-col gap-1 px-2 py-2.5 text-xs"
                >
                  <Phone className="size-4" /> Call
                </a>
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline flex-col gap-1 px-2 py-2.5 text-xs"
                >
                  <MessageCircle className="size-4" /> WhatsApp
                </a>
                <a
                  href={`mailto:${agent.email}?subject=${encodeURIComponent(p.title)}`}
                  className="btn btn-outline flex-col gap-1 px-2 py-2.5 text-xs"
                >
                  <Mail className="size-4" /> Email
                </a>
              </div>
            )}
            <div className="border-t border-line pt-5">
              <HomeActions
                home={`p:${p.slug}`}
                purpose={p.purpose}
                price={p.price}
                title={p.title}
              />
            </div>
            <div className="border-t border-line pt-5">
              <p className="mb-3 font-serif text-lg">
                {p.type === "land" || p.status === "off-plan"
                  ? "Book a site visit"
                  : "Book a visit"}
              </p>
              <LeadForm
                topic="viewing"
                property={p.slug}
                showViewing
                defaultMessage={`Hi, I'm interested in ${p.title}. Please send me more details.`}
                submitLabel="Request a visit"
              />
            </div>
          </div>
        </aside>
      </div>

      {/* Similar */}
      <section className="container-x pt-20">
        <h2 className="h-section mb-8">Similar properties</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {similar.map((s) => (
            <PropertyCard key={s.slug} p={s} />
          ))}
        </div>
      </section>

      {/* Mobile action bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 p-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <div className="mr-auto min-w-0">
            <p className="truncate text-sm font-bold">{formatPrice(p)}</p>
            <p className="truncate text-xs text-muted">{p.title}</p>
          </div>
          {agent && (
            <a
              href={`tel:${agent.phone.replace(/[^+\d]/g, "")}`}
              className="btn btn-outline px-3"
              aria-label="Call advisor"
            >
              <Phone className="size-4" />
            </a>
          )}
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline px-3"
              aria-label="WhatsApp advisor"
            >
              <MessageCircle className="size-4" />
            </a>
          )}
          <a href="#enquire" className="btn btn-gold">
            Enquire about this home
          </a>
        </div>
      </div>
    </article>
  );
}
