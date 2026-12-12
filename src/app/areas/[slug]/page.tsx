import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Car, CheckCircle2, TrainFront } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { PropertyCard } from "@/components/PropertyCard";
import { areas, cityOf, getArea } from "@/data/areas";
import { market } from "@/data/market";
import { properties } from "@/data/properties";
import { formatMoney } from "@/lib/format";
import { commutes, priceTrend, scoreLabels } from "@/lib/valuation";

export function generateStaticParams() {
  return areas.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/areas/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const a = getArea(slug);
  if (!a) return {};
  return {
    title: `${a.name}, ${cityOf(a.slug)?.name}: prices, rents & guide`,
    description: `${a.tagline}. Price per sq ft, rent, growth, commute times and liveability scores for ${a.name}.`,
  };
}

export default async function AreaPage({ params }: PageProps<"/areas/[slug]">) {
  const { slug } = await params;
  const a = getArea(slug);
  const m = market[slug];
  if (!a || !m) notFound();
  const city = cityOf(slug);
  const trend = priceTrend(slug);
  const top = Math.max(...trend.map((t) => t.rate));
  const list = properties.filter((p) => p.area === slug);
  const score =
    Object.values(m.scores).reduce((s, n) => s + n, 0) /
    Object.values(m.scores).length;

  return (
    <>
      <PageHeader
        title={`Living in ${a.name}`}
        crumbs={[{ href: "/areas", label: "Localities" }, { label: a.name }]}
        text={`${a.tagline}, ${city?.name}.`}
      />
      <div className="container-x space-y-14 py-12">
        <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
          <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-sand">
            <Image
              src={a.image}
              alt={a.name}
              fill
              sizes="(min-width:1024px) 60vw, 100vw"
              className="object-cover"
              priority
            />
          </div>
          <dl className="grid grid-cols-2 gap-4 self-start">
            {[
              ["Price per sq ft", formatMoney(m.rate)],
              ["Rent per sq ft", `${formatMoney(m.rent)} /month`],
              ["Price growth", `+${m.growth}% a year`],
              ["Rental yield", `${((m.rent * 12 * 100) / m.rate).toFixed(1)}%`],
              ["Liveability", `${score.toFixed(1)} / 10`],
              ["Our listings", String(list.length)],
            ].map(([k, v]) => (
              <div key={k} className="card p-4">
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="mt-1 text-lg font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <section className="card p-6">
            <h2 className="font-serif text-2xl">Price trend</h2>
            <p className="text-sm text-muted">
              Average price per sq ft, last 5 years
            </p>
            <div
              className="mt-6 flex h-48 items-end gap-3"
              role="img"
              aria-label={`Price per sq ft rose from ${formatMoney(trend[0].rate)} to ${formatMoney(trend.at(-1)!.rate)}`}
            >
              {trend.map((t) => (
                <div
                  key={t.year}
                  className="flex flex-1 flex-col items-center gap-2"
                >
                  <span className="text-[11px] font-semibold">
                    {formatMoney(t.rate).replace("₹", "₹")}
                  </span>
                  <div
                    className="w-full rounded-t-md bg-gold"
                    style={{ height: `${(t.rate / top) * 140}px` }}
                  />
                  <span className="text-xs text-muted">{t.year}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="card p-6">
            <h2 className="font-serif text-2xl">Liveability scores</h2>
            <ul className="mt-5 space-y-3">
              {(Object.keys(scoreLabels) as (keyof typeof scoreLabels)[]).map(
                (k) => (
                  <li key={k}>
                    <div className="flex justify-between text-sm">
                      <span>{scoreLabels[k]}</span>
                      <span className="font-semibold">{m.scores[k]}/10</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-sand">
                      <div
                        className="h-2 rounded-full bg-ink"
                        style={{ width: `${m.scores[k] * 10}%` }}
                      />
                    </div>
                  </li>
                ),
              )}
            </ul>
          </section>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <section className="card p-6">
            <h2 className="font-serif text-2xl">Commute times</h2>
            <p className="text-sm text-muted">
              Typical weekday travel, rough estimates
            </p>
            <table className="mt-4 w-full text-sm">
              <thead className="text-left text-muted">
                <tr>
                  <th className="py-2 font-medium">To</th>
                  <th className="py-2 font-medium">Distance</th>
                  <th className="py-2 font-medium">
                    <Car className="inline size-4" /> Car
                  </th>
                  <th className="py-2 font-medium">
                    <TrainFront className="inline size-4" /> Metro / bus
                  </th>
                </tr>
              </thead>
              <tbody>
                {commutes(slug, a.city).map((c) => (
                  <tr key={c.hub} className="border-t border-line">
                    <td className="py-2.5 font-medium">{c.hub}</td>
                    <td>{c.km} km</td>
                    <td>{c.car} min</td>
                    <td>{c.transit} min</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="card p-6">
            <h2 className="font-serif text-2xl">Why people choose {a.name}</h2>
            <ul className="mt-4 space-y-2">
              {m.highlights.map((h) => (
                <li key={h} className="flex gap-2 text-sm">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-gold" />
                  {h}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link
                href={`/properties?q=${encodeURIComponent(a.name.split(",")[0])}`}
                className="btn btn-primary"
              >
                Homes in {a.name.split(",")[0]}
              </Link>
              <Link href="/valuation" className="btn btn-outline">
                Value my home here
              </Link>
            </div>
          </section>
        </div>

        {list.length > 0 && (
          <section>
            <h2 className="h-section mb-8 text-2xl sm:text-3xl">
              Listed in {a.name}
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {list.slice(0, 6).map((p) => (
                <PropertyCard key={p.slug} p={p} />
              ))}
            </div>
          </section>
        )}
        <p className="text-xs text-muted">
          Sample figures for illustration, not registered-deal data.
        </p>
      </div>
    </>
  );
}
