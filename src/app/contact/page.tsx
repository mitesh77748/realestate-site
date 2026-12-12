import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { LeadForm } from "@/components/LeadForm";
import { PageHeader } from "@/components/PageHeader";
import { agents } from "@/data/agents";
import { areas, cities } from "@/data/areas";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact us",
  description: `Call, WhatsApp or visit ${site.name}. Advisors in 7 Indian cities.`,
};

export default function ContactPage() {
  const desks = cities.map((c) => ({
    city: c,
    localities: areas.filter((a) => a.city === c.slug).map((a) => a.name),
    advisor: agents.find((a) => a.areas.some((s) => areas.find((x) => x.slug === s)?.city === c.slug)),
  }));

  return (
    <>
      <PageHeader title="Contact us" crumbs={[{ label: "Contact" }]} text="Call, WhatsApp or send a message. We reply within one working hour." />
      <div className="container-x grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-12">
          <section className="grid gap-4 sm:grid-cols-2">
            <a href={`tel:${site.phone.replace(/[^+\d]/g, "")}`} className="card flex gap-4 p-5 hover:shadow-lift">
              <Phone className="size-6 text-gold" />
              <span>
                <span className="block font-semibold">Call us</span>
                <span className="text-sm text-muted">{site.phone}</span>
              </span>
            </a>
            <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer" className="card flex gap-4 p-5 hover:shadow-lift">
              <MessageCircle className="size-6 text-gold" />
              <span>
                <span className="block font-semibold">WhatsApp</span>
                <span className="text-sm text-muted">Chat with an advisor</span>
              </span>
            </a>
            <a href={`mailto:${site.email}`} className="card flex gap-4 p-5 hover:shadow-lift">
              <Mail className="size-6 text-gold" />
              <span>
                <span className="block font-semibold">Email</span>
                <span className="text-sm text-muted">{site.email}</span>
              </span>
            </a>
            <div className="card flex gap-4 p-5">
              <Clock className="size-6 text-gold" />
              <span>
                <span className="block font-semibold">Office hours</span>
                <span className="text-sm text-muted">{site.hours} IST</span>
              </span>
            </div>
          </section>

          <section>
            <h2 className="h-section text-2xl sm:text-3xl">Head office</h2>
            <p className="mt-3 flex items-start gap-2 text-ink/80">
              <MapPin className="mt-1 size-4 shrink-0 text-gold" /> {site.address}
            </p>
          </section>

          <section>
            <h2 className="h-section text-2xl sm:text-3xl">City desks</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {desks.map(({ city, localities, advisor }) => (
                <div key={city.slug} className="card p-5">
                  <p className="font-serif text-xl">{city.name}</p>
                  <p className="mt-1 text-sm text-muted">{localities.join(" · ")}</p>
                  {advisor && (
                    <p className="mt-3 text-sm">
                      <Link href={`/agents/${advisor.slug}`} className="font-semibold hover:text-gold-dark">
                        {advisor.name}
                      </Link>{" "}
                      ·{" "}
                      <a href={`tel:${advisor.phone.replace(/[^+\d]/g, "")}`} className="text-muted hover:text-ink">
                        {advisor.phone}
                      </a>
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside>
          <div className="card p-6 lg:sticky lg:top-32">
            <p className="font-serif text-2xl">Send us a message</p>
            <p className="mt-1 mb-5 text-sm text-muted">Tell us what you&apos;re looking for: city, budget, BHK and when you plan to move.</p>
            <LeadForm topic="contact" submitLabel="Send message" />
          </div>
        </aside>
      </div>
    </>
  );
}
