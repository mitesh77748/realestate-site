import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { BadgeCheck, Briefcase, Languages, MapPin, Star } from "lucide-react";
import { AgentContact } from "@/components/AgentContact";
import { LeadForm } from "@/components/LeadForm";
import { PageHeader } from "@/components/PageHeader";
import { PropertyCard } from "@/components/PropertyCard";
import { agents, getAgent } from "@/data/agents";
import { getArea } from "@/data/areas";
import { properties } from "@/data/properties";

export function generateStaticParams() {
  return agents.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/agents/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const a = getAgent(slug);
  if (!a) return { title: "Advisor not found" };
  return { title: `${a.name} – ${a.title}`, description: a.bio };
}

export default async function AgentPage({ params }: PageProps<"/agents/[slug]">) {
  const { slug } = await params;
  const a = getAgent(slug);
  if (!a) notFound();
  const listings = properties.filter((p) => p.agent === a.slug);

  return (
    <>
      <PageHeader title={a.name} crumbs={[{ href: "/agents", label: "Advisors" }, { label: a.name }]} text={a.title} />
      <div className="container-x grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-12">
          <section className="grid gap-8 sm:grid-cols-[220px_1fr]">
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-sand">
              <Image src={a.photo} alt={a.name} fill sizes="220px" className="object-cover object-top" priority />
            </div>
            <div className="space-y-5">
              <p className="flex items-center gap-1.5 font-semibold">
                <Star className="size-5 fill-gold text-gold" /> {a.rating.toFixed(1)} rating
                <BadgeCheck className="size-5 text-success" />
              </p>
              <p className="text-lg leading-relaxed">{a.bio}</p>
              <dl className="grid gap-4 sm:grid-cols-3">
                {[
                  ["Experience", `${a.yearsExperience} years`],
                  ["Deals closed", String(a.dealsClosed)],
                  ["Live listings", String(listings.length)],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-cream p-4">
                    <dt className="text-xs text-muted">{k}</dt>
                    <dd className="font-serif text-2xl">{v}</dd>
                  </div>
                ))}
              </dl>
              <ul className="space-y-2 text-sm">
                <li className="flex gap-2">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-gold" /> {a.areas.map((s) => getArea(s)?.name).join(", ")}
                </li>
                <li className="flex gap-2">
                  <Briefcase className="mt-0.5 size-4 shrink-0 text-gold" /> {a.specialties.join(", ")}
                </li>
                <li className="flex gap-2">
                  <Languages className="mt-0.5 size-4 shrink-0 text-gold" /> {a.languages.join(", ")}
                </li>
              </ul>
            </div>
          </section>

          {listings.length > 0 && (
            <section>
              <h2 className="h-section mb-6 text-2xl sm:text-3xl">Listings by {a.name.split(" ")[0]}</h2>
              <div className="grid gap-6 sm:grid-cols-2">
                {listings.map((p) => (
                  <PropertyCard key={p.slug} p={p} />
                ))}
              </div>
            </section>
          )}
        </div>

        <aside>
          <div className="card space-y-5 p-6 lg:sticky lg:top-32">
            <p className="font-serif text-lg">Talk to {a.name.split(" ")[0]}</p>
            <AgentContact agent={a} />
            <div className="border-t border-line pt-5">
              <LeadForm topic="contact" advisor={a.slug} defaultMessage={`Hi ${a.name.split(" ")[0]}, please call me back about buying or renting a property.`} submitLabel="Request a call back" />
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
