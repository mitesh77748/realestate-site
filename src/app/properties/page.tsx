import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { ListingFilters } from "@/components/listings/ListingFilters";
import { ListingsMap, type MapItem } from "@/components/listings/ListingsMap";
import { PropertyCard } from "@/components/PropertyCard";
import { SaveSearchButton } from "@/components/SaveSearchButton";
import { JustListed } from "@/components/JustListed";
import { SearchRecorder } from "@/components/SearchRecorder";
import { shortMoney } from "@/lib/filters";
import { formatPrice, typePlurals } from "@/lib/format";
import {
  parseFilters,
  searchProperties,
  type SearchFilters,
} from "@/lib/search";
import { site } from "@/lib/site";
import { cities } from "@/data/areas";

export const metadata: Metadata = {
  title: "Properties for sale & rent",
  description: `Search flats, villas, new projects, commercial property and plots across ${site.country}. Filter by city, budget, BHK and 3D tours.`,
};

/** The search as a query string, without the grid/map choice. */
function queryOf(params: Record<string, string | string[] | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    const one = Array.isArray(v) ? v[0] : v;
    if (one && k !== "view") q.set(k, one);
  }
  q.sort();
  const s = q.toString();
  return s ? `?${s}` : "";
}

function headingFor(f: SearchFilters) {
  let what = "Properties";
  if (f.type) what = typePlurals[f.type];
  else if (f.category === "commercial") what = "Commercial properties";
  else if (f.category === "land") what = "Plots";
  else if (f.category === "residential") what = "Homes";
  if (f.status === "off-plan") what = `New projects – ${what.toLowerCase()}`;
  if (f.status === "ready") what = `Ready-to-move ${what.toLowerCase()}`;
  const purpose =
    f.purpose === "rent"
      ? " for rent"
      : f.purpose === "sale"
        ? " for sale"
        : "";
  const city = cities.find((c) => c.slug === f.city)?.name;
  const where = f.q ? ` matching “${f.q}”` : ` in ${city ?? site.country}`;
  return `${what}${purpose}${where}`;
}

export default function PropertiesPage(props: PageProps<"/properties">) {
  return (
    <Suspense fallback={<ListingsSkeleton />}>
      <Listings searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Listings({
  searchParams,
}: Pick<PageProps<"/properties">, "searchParams">) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const view = params.view === "map" ? "map" : "grid";
  const results = searchProperties(filters);
  const mapItems: MapItem[] = results.map((p) => ({
    slug: p.slug,
    title: p.title,
    priceLabel: formatPrice(p),
    pinLabel: shortMoney(p.price) + (p.purpose === "rent" ? "/mo" : ""),
    address: p.address,
    image: p.images[0],
    lat: p.lat,
    lng: p.lng,
  }));

  return (
    <>
      <PageHeader title={headingFor(filters)} />
      <div className="container-x py-8">
        <div className="mb-4 flex justify-end">
          <SaveSearchButton
            query={queryOf(params)}
            label={headingFor(filters)}
            slugs={results.map((p) => p.slug)}
          />
        </div>
        <ListingFilters
          key={JSON.stringify(params)}
          filters={filters}
          view={view}
          count={results.length}
        />
        <SearchRecorder query={queryOf(params)} />
        <JustListed filters={filters} />

        {results.length === 0 ? (
          <div className="card mt-8 flex flex-col items-center gap-3 px-6 py-20 text-center">
            <SearchX className="size-10 text-gold" />
            <h2 className="font-serif text-2xl">
              No properties match these filters
            </h2>
            <p className="max-w-md text-muted">
              Try a wider price range or a different area, or ask an advisor to
              tell you about new launches first.
            </p>
            <div className="mt-2 flex gap-2">
              <Link href="/properties" className="btn btn-primary">
                Clear all filters
              </Link>
              <Link href="/contact" className="btn btn-outline">
                Ask an advisor
              </Link>
            </div>
          </div>
        ) : view === "map" ? (
          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div className="order-2 grid gap-6 sm:grid-cols-2 lg:order-1 lg:grid-cols-1 xl:grid-cols-2">
              {results.map((p) => (
                <PropertyCard key={p.slug} p={p} />
              ))}
            </div>
            <div className="order-1 lg:order-2">
              <ListingsMap
                items={mapItems}
                center={site.mapCenter}
                className="h-[420px] lg:sticky lg:top-32 lg:h-[calc(100vh-10rem)]"
              />
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((p, i) => (
              <PropertyCard key={p.slug} p={p} priority={i < 3} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function PageHeader({ title }: { title: string }) {
  return (
    <div className="border-b border-line bg-cream">
      <div className="container-x py-10">
        <nav className="text-xs text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-ink">
            Home
          </Link>{" "}
          / <span className="text-ink">Properties</span>
        </nav>
        <h1 className="mt-3 font-serif text-3xl sm:text-4xl">{title}</h1>
      </div>
    </div>
  );
}

function ListingsSkeleton() {
  return (
    <>
      <PageHeader title="Properties" />
      <div className="container-x py-8">
        <div className="card h-16 animate-pulse bg-cream" />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="card h-96 animate-pulse bg-cream" />
          ))}
        </div>
      </div>
    </>
  );
}
