/* eslint-disable @next/next/no-img-element -- owner photos come from our own upload route */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { LeadForm } from "@/components/LeadForm";
import { HomeActions } from "@/components/HomeActions";
import { cityOf, getArea } from "@/data/areas";
import { formatCompactMoney, formatMoney, typeLabels } from "@/lib/format";
import { getListing } from "@/lib/listings";
import { photoUrl, placeLine } from "@/lib/listing-types";
import { TourSection } from "@/components/tour/TourSection";
import { planFor } from "@/lib/plan-generator";
import { walkSpecFor } from "@/lib/walk-spec";
import { furnishIncludes, furnishLabels, tourStyleFor } from "@/lib/tour-style";

export async function generateMetadata({
  params,
}: PageProps<"/owners/[id]">): Promise<Metadata> {
  const { id } = await params;
  const l = await getListing(id);
  if (!l || l.status !== "live")
    return { title: "Listing not found", robots: { index: false } };
  return {
    title: `${l.title} – ${formatCompactMoney(l.price)}${l.purpose === "rent" ? " /month" : ""}`,
    description: l.description.slice(0, 155),
    openGraph: l.photos[0] ? { images: [photoUrl(l.photos[0])] } : undefined,
  };
}

export default function OwnerListingPage({
  params,
}: PageProps<"/owners/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="container-x py-24">
          <div className="card h-96 animate-pulse bg-cream" />
        </div>
      }
    >
      <Listing params={params} />
    </Suspense>
  );
}

async function Listing({ params }: Pick<PageProps<"/owners/[id]">, "params">) {
  const { id } = await params;
  const l = await getListing(id);
  if (!l || l.status !== "live") notFound();
  const area = getArea(l.area);
  const city = cityOf(l.area);
  // Big cover photo with 2 or 4 smaller ones beside it; any others go further down the page.
  const n = l.photos.length;
  const top = n >= 5 ? 5 : n >= 3 ? 3 : n;
  const grid =
    top === 5
      ? "sm:grid-cols-4 sm:grid-rows-2"
      : top === 3
        ? "sm:grid-cols-3 sm:grid-rows-2"
        : top === 2
          ? "sm:grid-cols-2"
          : "";
  // A 3D tour built from this home's own rooms, size and furnishing.
  const text = `${l.title} · ${l.description}`;
  const plan = planFor({ type: l.type, beds: l.beds, baths: l.baths, sqft: l.sqft, text });
  const style = plan
    ? tourStyleFor({ id: l.id, type: l.type, furnishing: l.furnishing, floor: l.floor, text })
    : undefined;
  const walk = plan
    ? walkSpecFor({ slug: l.id, type: l.type, title: l.title, floorPlan: plan, floor: l.floor, beds: l.beds, baths: l.baths, sqft: l.sqft }, style)
    : undefined;
  const facts: [string, string][] = [
    ["Type", typeLabels[l.type]],
    ...(l.beds ? [["Bedrooms", `${l.beds} BHK`] as [string, string]] : []),
    ["Bathrooms", String(l.baths)],
    ["Carpet area", `${l.sqft.toLocaleString("en-IN")} sq ft`],
    [
      "Price per sq ft",
      l.purpose === "sale" ? formatMoney(Math.round(l.price / l.sqft)) : "—",
    ],
    ...(l.floor ? [["Floor", l.floor] as [string, string]] : []),
    ...(l.facing ? [["Facing", l.facing] as [string, string]] : []),
    ["Furnishing", l.furnishing || "—"],
    ["Possession", l.possession],
    ...(l.builder ? [["Builder", l.builder] as [string, string]] : []),
    ...(l.rera ? [["RERA number", l.rera] as [string, string]] : []),
  ];

  return (
    <>
      <PageHeader
        title={l.title}
        crumbs={[{ href: "/owners", label: "By owners" }, { label: l.title }]}
        text={placeLine(l.address, area?.name, city?.name)}
      />
      <div className="container-x grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-10">
          <div className={`grid gap-3 ${grid}`}>
            {l.photos.slice(0, top).map((p, i) => (
              <div
                key={p}
                className={`overflow-hidden rounded-2xl bg-sand ${i === 0 && top >= 3 ? "aspect-[4/3] sm:col-span-2 sm:row-span-2 sm:aspect-auto" : i === 0 ? "aspect-[4/3]" : "hidden aspect-[4/3] sm:block"}`}
              >
                <img
                  src={photoUrl(p)}
                  alt={`${l.title}, photo ${i + 1}`}
                  className="size-full object-cover"
                />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <p className="text-3xl font-bold">
              {formatCompactMoney(l.price)}
              {l.purpose === "rent" && (
                <span className="text-base font-normal text-muted">
                  {" "}
                  /month
                </span>
              )}
            </p>
            <p className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-sm text-emerald-900">
              <ShieldCheck className="size-4" />
              {l.source === "team"
                ? l.launch
                  ? "New launch, listed by Aurelia Estates"
                  : "Listed by Aurelia Estates"
                : "Posted by the owner, checked by our team"}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {facts.map(([k, v]) => (
              <div key={k} className="rounded-xl bg-cream p-4">
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="mt-1 font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <section>
            <h2 className="font-serif text-2xl">About this home</h2>
            <div className="mt-3 space-y-3 leading-relaxed whitespace-pre-line text-ink/85">
              {l.description}
            </div>
          </section>
          {plan && style && (
            <section id="tour" className="scroll-mt-28">
              <h2 className="font-serif text-2xl">Walk through in 3D</h2>
              <p className="mt-1 mb-4 text-sm text-muted">
                Built from this home&apos;s rooms and size. {furnishLabels[style.furnishing]}
                {style.listed ? "" : " (assumed)"}: {furnishIncludes[style.furnishing]}. Walk inside room by
                room, see the building from outside, or open the 3D floor model.
              </p>
              <TourSection
                plan={plan}
                title={l.title}
                poster={l.photos[0] ? photoUrl(l.photos[0]) : ""}
                style={style}
                ownPanos={l.panos}
                walk={walk}
              />
            </section>
          )}
          {l.photos.length > top && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {l.photos.slice(top).map((p, i) => (
                <img
                  key={p}
                  src={photoUrl(p)}
                  alt={`${l.title}, photo ${i + top + 1}`}
                  loading="lazy"
                  className="aspect-[4/3] w-full rounded-xl object-cover"
                />
              ))}
            </div>
          )}
          {area && (
            <Link href={`/areas/${area.slug}`} className="btn btn-outline">
              Living in {area.name}: prices, schools, commute
            </Link>
          )}
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card mb-6 p-6">
            <HomeActions
              home={`o:${l.id}`}
              purpose={l.purpose}
              price={l.price}
              title={l.title}
            />
          </div>
          <div className="card p-6">
            <h2 className="font-serif text-2xl">Book a visit</h2>
            <p className="mt-1 text-sm text-muted">
              We confirm a time with the owner and come with you.
            </p>
            <div className="mt-5">
              <LeadForm
                topic="viewing"
                showViewing
                defaultMessage={`I'd like to see "${l.title}" (owner listing ${l.id}).`}
                submitLabel="Request a visit"
              />
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
