import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { areas, cities } from "@/data/areas";
import { market } from "@/data/market";
import { formatMoney } from "@/lib/format";

export const metadata: Metadata = {
  title: "Locality guides",
  description:
    "Price per sq ft, rents, price growth, commute times and liveability scores for India's most popular localities.",
};

export default function AreasPage() {
  return (
    <>
      <PageHeader
        title="Locality guides"
        crumbs={[{ label: "Localities" }]}
        text="Prices, rents, growth, commute times and what it's like to live there, for every locality we cover."
      />
      <div className="container-x space-y-14 py-12">
        {cities.map((c) => {
          const list = areas.filter((a) => a.city === c.slug);
          if (!list.length) return null;
          return (
            <section key={c.slug}>
              <h2 className="h-section text-2xl sm:text-3xl">{c.name}</h2>
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((a) => {
                  const m = market[a.slug];
                  return (
                    <Link
                      key={a.slug}
                      href={`/areas/${a.slug}`}
                      className="group card overflow-hidden transition-shadow hover:shadow-lift"
                    >
                      <div className="relative aspect-[16/9] bg-sand">
                        <Image
                          src={a.image}
                          alt=""
                          fill
                          sizes="(min-width:1024px) 33vw, 50vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                      <div className="p-5">
                        <p className="font-serif text-xl">{a.name}</p>
                        <p className="text-sm text-muted">{a.tagline}</p>
                        {m && (
                          <p className="mt-3 text-sm">
                            <span className="font-semibold">
                              {formatMoney(m.rate)}
                            </span>
                            <span className="text-muted"> /sq ft · </span>
                            <span className="font-semibold text-success">
                              +{m.growth}%
                            </span>
                            <span className="text-muted"> a year</span>
                          </p>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
        <p className="text-xs text-muted">
          Sample figures for illustration. Your advisor shares registered-deal
          data for your society.
        </p>
      </div>
    </>
  );
}
