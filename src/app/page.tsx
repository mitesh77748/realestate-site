import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Box,
  Building,
  Building2,
  Calculator,
  Footprints,
  House,
  Hotel,
  KeyRound,
  LandPlot,
  Layers,
  Quote,
  Store,
  TrendingUp,
  Warehouse,
} from "lucide-react";
import { PropertyCard } from "@/components/PropertyCard";
import { SectionHeading } from "@/components/SectionHeading";
import { agents } from "@/data/agents";
import { areas, cities } from "@/data/areas";
import { properties } from "@/data/properties";
import { testimonials } from "@/data/testimonials";
import { bhk, formatPrice } from "@/lib/format";
import { img } from "@/lib/images";
import { site } from "@/lib/site";
import type { PropertyType } from "@/lib/types";

const typeTiles: { type: PropertyType; label: string; icon: React.ElementType }[] = [
  { type: "villa", label: "Villas", icon: House },
  { type: "apartment", label: "Apartments", icon: Building2 },
  { type: "penthouse", label: "Penthouses", icon: Hotel },
  { type: "house", label: "Independent houses", icon: House },
  { type: "townhouse", label: "Row houses", icon: Building },
  { type: "office", label: "Office spaces", icon: Building2 },
  { type: "retail", label: "Shops & showrooms", icon: Store },
  { type: "warehouse", label: "Warehouses", icon: Warehouse },
  { type: "land", label: "Plots", icon: LandPlot },
];

export default function Home() {
  const featured = properties.filter((p) => p.featured).slice(0, 6);
  const projects = properties.filter((p) => p.status === "off-plan").slice(0, 3);
  const tourHome = properties.find((p) => p.slug === "amaya-villas-sarjapur-4bhk") ?? properties[0];
  const cityCounts = new Map(
    cities.map((c) => [c.slug, properties.filter((p) => areas.find((a) => a.slug === p.area)?.city === c.slug).length]),
  );

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative isolate overflow-hidden bg-ink">
        <Image
          src={img.mumbaiSkyline}
          alt="Mumbai skyline"
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover opacity-70"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/70 via-ink/30 to-ink/80" />
        <div className="container-x flex min-h-[min(700px,calc(100svh-10rem))] flex-col justify-between gap-8 py-10 lg:py-12">
          <div className="max-w-4xl text-white">
            <p className="eyebrow text-gold">Mumbai · Bengaluru · Pune · Gurugram · Hyderabad · Noida · Chennai</p>
            <h1 className="h-display mt-3 text-white lg:text-[clamp(2.5rem,min(4vw,7.5svh),3.75rem)]">
              Find your dream home in India. Step inside <em className="text-gold not-italic">before</em> you visit.
            </h1>
            <p className="mt-4 max-w-xl text-lg text-white/80">
              RERA-registered projects, ready-to-move flats, villas, offices and plots, with photos, floor plans and a walk-through 3D tour.
            </p>
          </div>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 text-sm">
              <Link href="/properties?tour=3d" className="btn btn-ghost-light py-1.5">
                <Box className="size-4" /> Homes with 3D tours
              </Link>
              <Link href="/projects" className="btn btn-ghost-light py-1.5">
                <TrendingUp className="size-4" /> New launches
              </Link>
              <Link href="/properties?category=land" className="btn btn-ghost-light py-1.5">
                <LandPlot className="size-4" /> Plots for sale
              </Link>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 text-white backdrop-blur-md">
              <p className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">Explore by city</p>
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible">
                {cities.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/properties?city=${c.slug}`}
                    className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-white"
                  >
                    {c.name}
                    <span className="rounded-full bg-cream px-2 py-0.5 text-xs font-medium text-muted">{cityCounts.get(c.slug) ?? 0}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Stats ---------- */}
      <section className="border-b border-line bg-cream">
        <div className="container-x grid grid-cols-2 gap-6 py-10 md:grid-cols-4">
          {site.stats.map((s) => (
            <div key={s.label} className="text-center">
              <p className="font-serif text-3xl sm:text-4xl">{s.value}</p>
              <p className="mt-1 text-sm text-muted">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Featured ---------- */}
      <section className="container-x py-20">
        <SectionHeading
          eyebrow="Featured"
          title="Hand-picked properties"
          text="Hand-picked by our advisors this month, across every city and budget."
          link={{ href: "/properties", label: "View all properties" }}
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => (
            <PropertyCard key={p.slug} p={p} />
          ))}
        </div>
      </section>

      {/* ---------- 3D tour highlight ---------- */}
      <section className="bg-ink py-20 text-white">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="eyebrow">New · 3D home tours</p>
            <h2 className="h-section mt-3 text-white">Walk through every room, from your sofa.</h2>
            <p className="mt-4 text-lg text-white/70">
              Pick a home and step inside. See the layout from above, walk room to room, and check the size of every space before you book a site visit, even from abroad.
            </p>
            <ul className="mt-8 space-y-4">
              {[
                { icon: Box, title: "Dollhouse view", text: "Spin the whole home and see how the rooms connect." },
                { icon: Footprints, title: "Walk-through mode", text: "Move through each room at eye level, like you're there." },
                { icon: Layers, title: "Every floor & room", text: "Switch floors and jump straight to any room." },
              ].map((f) => (
                <li key={f.title} className="flex gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 text-gold">
                    <f.icon className="size-5" />
                  </span>
                  <span>
                    <span className="block font-semibold">{f.title}</span>
                    <span className="text-sm text-white/65">{f.text}</span>
                  </span>
                </li>
              ))}
            </ul>
            <Link href={`/properties/${tourHome.slug}#tour`} className="btn btn-gold mt-9">
              Try the 3D tour <ArrowRight className="size-4" />
            </Link>
          </div>
          <Link href={`/properties/${tourHome.slug}#tour`} className="group relative block aspect-[4/3] overflow-hidden rounded-3xl">
            <Image src={tourHome.images[1]} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-ink/35" />
            <div className="absolute inset-0 grid place-items-center">
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-ink shadow-lift">
                <Box className="size-5 text-gold" /> Explore {tourHome.title} in 3D
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* ---------- Browse by type ---------- */}
      <section className="container-x py-20">
        <SectionHeading eyebrow="All property types" title="What are you looking for?" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {typeTiles.map((t) => {
            const count = properties.filter((p) => p.type === t.type).length;
            return (
              <Link
                key={t.type}
                href={`/properties?type=${t.type}`}
                className="group card flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lift"
              >
                <span className="grid size-12 place-items-center rounded-xl bg-cream text-gold transition-colors group-hover:bg-ink group-hover:text-white">
                  <t.icon className="size-6" />
                </span>
                <span>
                  <span className="block font-semibold">{t.label}</span>
                  <span className="text-sm text-muted">{count} listings</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ---------- New projects ---------- */}
      <section className="bg-cream py-20">
        <div className="container-x">
          <SectionHeading
            eyebrow="RERA-registered"
            title="New projects & launches"
            text="Book early at launch prices with construction-linked payment plans."
            link={{ href: "/projects", label: "All new projects" }}
          />
          <div className="grid gap-6 lg:grid-cols-3">
            {projects.map((p) => (
              <Link key={p.slug} href={`/properties/${p.slug}`} className="group card overflow-hidden">
                <div className="relative aspect-[16/10]">
                  <Image src={p.images[0]} alt={p.title} fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover" />
                  <span className="absolute top-3 left-3 rounded-full bg-white px-3 py-1 text-xs font-semibold">
                    Possession {p.possession ?? p.paymentPlan?.handover}
                  </span>
                </div>
                <div className="space-y-3 p-5">
                  <div>
                    <h3 className="font-serif text-xl group-hover:text-gold-dark">{p.title}</h3>
                    <p className="text-sm text-muted">
                      {p.paymentPlan?.developer} · {bhk(p.beds)}
                    </p>
                  </div>
                  <p className="text-lg font-bold">{formatPrice(p)}</p>
                  {p.paymentPlan && (
                    <div className="flex overflow-hidden rounded-lg text-center text-[11px] font-semibold">
                      <span className="bg-ink py-1.5 text-white" style={{ width: `${p.paymentPlan.onBooking}%` }}>
                        {p.paymentPlan.onBooking}%
                      </span>
                      <span className="bg-gold py-1.5 text-white" style={{ width: `${p.paymentPlan.duringConstruction}%` }}>
                        {p.paymentPlan.duringConstruction}%
                      </span>
                      <span className="bg-sand py-1.5" style={{ width: `${p.paymentPlan.onHandover}%` }}>
                        {p.paymentPlan.onHandover}%
                      </span>
                    </div>
                  )}
                  <p className="text-xs text-muted">Booking · Construction-linked · On possession</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Neighbourhoods ---------- */}
      <section className="container-x py-20">
        <SectionHeading
          eyebrow="Top cities"
          title="Explore homes across India"
          text="From sea-facing towers in Mumbai to gated villas in Bengaluru, find the city and locality that fit your life."
        />
        <div className="grid auto-rows-[220px] grid-cols-2 gap-4 md:grid-cols-4">
          {cities.map((a, i) => (
            <Link
              key={a.slug}
              href={`/properties?city=${a.slug}`}
              className={`group relative overflow-hidden rounded-2xl ${i === 0 ? "col-span-2 row-span-2" : ""}`}
            >
              <Image src={a.image} alt={a.name} fill sizes={i === 0 ? "50vw" : "25vw"} className="object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                <p className={`font-serif ${i === 0 ? "text-3xl" : "text-xl"}`}>{a.name}</p>
                <p className="text-sm text-white/75">
                  {areas
                    .filter((x) => x.city === a.slug)
                    .slice(0, 2)
                    .map((x) => x.name)
                    .join(" · ")}{" "}
                  · {cityCounts.get(a.slug)} listings
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------- Services ---------- */}
      <section className="container-x">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { icon: KeyRound, title: "Buy or rent", text: "Search every listing with smart filters, maps and 3D tours.", href: "/properties", cta: "Start searching" },
            { icon: TrendingUp, title: "Sell or rent out", text: "Get a free valuation and reach verified buyers and tenants fast.", href: "/sell", cta: "Get a valuation" },
            { icon: Calculator, title: "Plan your home loan", text: "See your monthly EMI before you fall in love with a home.", href: "/home-loan", cta: "EMI calculator" },
          ].map((s) => (
            <Link key={s.title} href={s.href} className="group card p-8 transition hover:shadow-lift">
              <s.icon className="size-8 text-gold" />
              <h3 className="mt-5 font-serif text-2xl">{s.title}</h3>
              <p className="mt-2 text-muted">{s.text}</p>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold">
                {s.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------- Testimonials ---------- */}
      <section className="container-x py-20">
        <SectionHeading eyebrow="Client stories" title="Trusted by families, NRIs & businesses" />
        <div className="grid gap-6 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <figure key={i} className="card flex flex-col p-8">
              <Quote className="size-8 text-gold" />
              <blockquote className="mt-4 flex-1 font-serif text-lg leading-relaxed">“{t.quote}”</blockquote>
              <figcaption className="mt-6 border-t border-line pt-4 text-sm">
                <span className="font-semibold">{t.name}</span>
                <span className="block text-muted">{t.detail}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ---------- Agents ---------- */}
      <section className="bg-cream py-20">
        <div className="container-x">
          <SectionHeading
            eyebrow="Our team"
            title="Advisors who know every locality"
            link={{ href: "/agents", label: "Meet all advisors" }}
          />
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {agents.slice(0, 4).map((a) => (
              <Link key={a.slug} href={`/agents/${a.slug}`} className="group">
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-sand">
                  <Image src={a.photo} alt={a.name} fill sizes="25vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                </div>
                <p className="mt-4 font-serif text-lg">{a.name}</p>
                <p className="text-sm text-muted">{a.title}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="container-x pt-20">
        <div className="relative isolate overflow-hidden rounded-3xl bg-ink px-8 py-14 text-white sm:px-14">
          <Image src={img.inVillaPool} alt="" fill sizes="100vw" className="-z-10 object-cover opacity-30" />
          <div className="max-w-2xl">
            <h2 className="h-section text-white">Want to sell or rent out your property?</h2>
            <p className="mt-4 text-lg text-white/75">
              Get a free, no-obligation valuation from a local expert within 24 hours. No brokerage until the deal is done.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/sell#valuation" className="btn btn-gold">
                Get my free valuation
              </Link>
              <Link href="/contact" className="btn btn-ghost-light">
                Talk to an advisor
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
