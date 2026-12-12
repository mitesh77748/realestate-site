import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Languages, MapPin, Star } from "lucide-react";
import { AgentContact } from "@/components/AgentContact";
import { PageHeader } from "@/components/PageHeader";
import { agents } from "@/data/agents";
import { getArea } from "@/data/areas";
import { properties } from "@/data/properties";

export const metadata: Metadata = {
  title: "Our property advisors",
  description: "Local property advisors in Mumbai, Bengaluru, Pune, Gurugram, Hyderabad, Noida and Chennai. Call or WhatsApp directly.",
};

export default function AgentsPage() {
  return (
    <>
      <PageHeader
        title="Advisors who know every locality"
        crumbs={[{ label: "Advisors" }]}
        text="Talk to a local expert in your city. Every advisor checks RERA records, titles and approvals before you sign, and speaks your language."
      />
      <div className="container-x grid gap-6 py-12 sm:grid-cols-2 lg:grid-cols-3">
        {agents.map((a) => {
          const count = properties.filter((p) => p.agent === a.slug).length;
          return (
            <article key={a.slug} className="card flex flex-col overflow-hidden">
              <Link href={`/agents/${a.slug}`} className="group relative block aspect-[4/3] overflow-hidden bg-sand">
                <Image
                  src={a.photo}
                  alt={a.name}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover object-top transition-transform duration-700 group-hover:scale-105"
                />
              </Link>
              <div className="flex flex-1 flex-col gap-3 p-5">
                <div>
                  <h2 className="font-serif text-xl">
                    <Link href={`/agents/${a.slug}`} className="hover:text-gold-dark">
                      {a.name}
                    </Link>
                  </h2>
                  <p className="text-sm text-muted">{a.title}</p>
                </div>
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  <Star className="size-4 fill-gold text-gold" /> {a.rating.toFixed(1)}
                  <span className="font-normal text-muted">
                    · {a.dealsClosed} deals · {a.yearsExperience} yrs · {count} listings
                  </span>
                  <BadgeCheck className="size-4 text-success" />
                </p>
                <ul className="space-y-1.5 text-sm text-ink/80">
                  <li className="flex gap-2">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-gold" />
                    {a.areas.map((s) => getArea(s)?.name).join(", ")}
                  </li>
                  <li className="flex gap-2">
                    <Languages className="mt-0.5 size-4 shrink-0 text-gold" />
                    {a.languages.join(", ")}
                  </li>
                </ul>
                <div className="mt-auto pt-2">
                  <AgentContact agent={a} />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
