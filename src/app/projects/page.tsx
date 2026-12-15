import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { JustListed } from "@/components/JustListed";
import { CalendarClock, MapPin, ShieldCheck } from "lucide-react";
import { areas, cities } from "@/data/areas";
import { properties } from "@/data/properties";
import { bhk, formatNumber, formatPrice, typeLabels } from "@/lib/format";

export const metadata: Metadata = {
  title: "New projects in India",
  description:
    "RERA-registered new launches and under-construction projects in Mumbai, Bengaluru, Pune, Gurugram, Hyderabad, Noida and Chennai.",
};

export default function ProjectsPage() {
  const projects = properties
    .filter((p) => p.status === "off-plan")
    .sort((a, b) => b.listedOn.localeCompare(a.listedOn));
  const byCity = cities
    .map((c) => ({
      city: c,
      list: projects.filter(
        (p) => areas.find((a) => a.slug === p.area)?.city === c.slug,
      ),
    }))
    .filter((g) => g.list.length > 0);

  return (
    <>
      <div className="border-b border-line bg-cream">
        <div className="container-x py-10">
          <nav className="text-xs text-muted" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-ink">
              Home
            </Link>{" "}
            / <span className="text-ink">New projects</span>
          </nav>
          <h1 className="mt-3 font-serif text-3xl sm:text-4xl">
            New projects & launches in India
          </h1>
          <p className="mt-3 max-w-2xl text-muted">
            RERA-registered launches with construction-linked payment plans.
            Check the builder, the possession date and the RERA number, and walk
            through a sample home in 3D before your site visit.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {byCity.map(({ city, list }) => (
              <a
                key={city.slug}
                href={`#${city.slug}`}
                className="chip hover:border-ink"
              >
                {city.name} · {list.length}
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="container-x space-y-16 py-12">
        <Suspense fallback={null}>
          <JustListed filters={{ status: "off-plan" }} title="Just launched" />
        </Suspense>
        {byCity.map(({ city, list }) => (
          <section key={city.slug} id={city.slug} className="scroll-mt-28">
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 className="h-section text-2xl sm:text-3xl">
                New projects in {city.name}
              </h2>
              <Link
                href={`/properties?city=${city.slug}&status=off-plan`}
                className="text-sm font-semibold text-gold-dark"
              >
                See all
              </Link>
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              {list.map((p) => {
                const area = areas.find((a) => a.slug === p.area);
                return (
                  <Link
                    key={p.slug}
                    href={`/properties/${p.slug}`}
                    className="group card grid overflow-hidden sm:grid-cols-[1fr_1.2fr]"
                  >
                    <div className="relative aspect-[4/3] sm:aspect-auto">
                      <Image
                        src={p.images[0]}
                        alt={p.title}
                        fill
                        sizes="(min-width: 1024px) 25vw, (min-width: 640px) 45vw, 100vw"
                        className="object-cover"
                      />
                    </div>
                    <div className="space-y-3 p-5">
                      <div>
                        <p className="text-xs font-semibold tracking-wide text-gold-dark uppercase">
                          {p.builder}
                        </p>
                        <h3 className="mt-1 font-serif text-xl group-hover:text-gold-dark">
                          {p.title}
                        </h3>
                        <p className="mt-1 flex items-center gap-1 text-sm text-muted">
                          <MapPin className="size-3.5" /> {area?.name},{" "}
                          {city.name}
                        </p>
                      </div>
                      <p className="text-lg font-bold">{formatPrice(p)}</p>
                      <p className="text-sm text-ink/80">
                        {bhk(p.beds)} {typeLabels[p.type]} ·{" "}
                        {formatNumber(p.sqft)} sq ft carpet
                      </p>
                      <ul className="space-y-1.5 text-sm">
                        <li className="flex items-center gap-2">
                          <CalendarClock className="size-4 text-gold" />{" "}
                          Possession {p.possession}
                        </li>
                        {p.rera && (
                          <li className="flex items-center gap-2">
                            <ShieldCheck className="size-4 text-success" /> RERA{" "}
                            {p.rera}
                          </li>
                        )}
                      </ul>
                      {p.paymentPlan && (
                        <p className="text-xs text-muted">
                          Payment plan {p.paymentPlan.onBooking}:
                          {p.paymentPlan.duringConstruction}:
                          {p.paymentPlan.onHandover}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
