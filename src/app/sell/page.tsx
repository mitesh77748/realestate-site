import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  BadgeIndianRupee,
  Box,
  Camera,
  FileCheck2,
  Handshake,
  ShieldCheck,
  Users,
} from "lucide-react";
import { LeadForm } from "@/components/LeadForm";
import { PageHeader } from "@/components/PageHeader";
import { img } from "@/lib/images";

export const metadata: Metadata = {
  title: "Sell or rent out your property",
  description:
    "Free valuation within 24 hours, professional photos and a 3D tour, verified buyers and tenants, and help with paperwork.",
};

const benefits = [
  {
    icon: BadgeIndianRupee,
    title: "Free valuation in 24 hours",
    text: "A local advisor compares recent deals in your society and locality, and tells you a realistic price.",
  },
  {
    icon: Camera,
    title: "Photos & 3D tour",
    text: "We photograph your home and build a 3D walk-through, so buyers and NRIs can visit online first.",
  },
  {
    icon: Users,
    title: "Verified buyers & tenants",
    text: "We check budget, loan eligibility and KYC before anyone visits, so you only meet serious people.",
  },
  {
    icon: FileCheck2,
    title: "Paperwork handled",
    text: "Sale agreement, leave-and-licence agreement, police verification, loan closure, NOC and registration.",
  },
  {
    icon: ShieldCheck,
    title: "Safe payments",
    text: "Token and payments go by bank transfer against a written receipt, never in cash.",
  },
  {
    icon: Handshake,
    title: "Pay only on success",
    text: "No upfront fees. Our brokerage is due only when the deal is registered or the lease is signed.",
  },
];

const steps = [
  [
    "Share details",
    "Tell us the location, size and your expected price or rent.",
  ],
  [
    "Get your valuation",
    "An advisor visits or calls with a price backed by recent deals.",
  ],
  [
    "Go live",
    "Photos, 3D tour and listing on our site, shared with matching buyers.",
  ],
  [
    "Close the deal",
    "We negotiate, draft the agreement and help with registration.",
  ],
];

export default function SellPage() {
  return (
    <>
      <PageHeader
        title="Sell or rent out your property"
        crumbs={[{ label: "Sell" }]}
        text="Flats, villas, plots, offices and shops in Mumbai, Bengaluru, Pune, Gurugram, Hyderabad, Noida and Chennai."
      >
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/valuation" className="btn btn-gold">
            Get an instant valuation
          </Link>
          <Link href="/account/listings" className="btn btn-outline">
            Post it yourself, free
          </Link>
        </div>
      </PageHeader>

      <div className="container-x grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-14">
          <section>
            <h2 className="h-section text-2xl sm:text-3xl">
              Why owners list with us
            </h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {benefits.map((b) => (
                <div key={b.title} className="card flex gap-4 p-5">
                  <b.icon className="size-7 shrink-0 text-gold" />
                  <div>
                    <h3 className="font-semibold">{b.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      {b.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="h-section text-2xl sm:text-3xl">How it works</h2>
            <ol className="mt-6 grid gap-5 sm:grid-cols-4">
              {steps.map(([title, text], i) => (
                <li key={title} className="relative rounded-2xl bg-cream p-5">
                  <span className="font-serif text-4xl text-gold-dark">
                    {i + 1}
                  </span>
                  <p className="mt-2 font-semibold">{title}</p>
                  <p className="mt-1 text-sm text-muted">{text}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="relative isolate overflow-hidden rounded-3xl bg-ink p-8 text-white sm:p-10">
            <Image
              src={img.inLivingLuxury}
              alt=""
              fill
              sizes="(min-width: 1024px) 60vw, 100vw"
              className="-z-10 object-cover opacity-30"
            />
            <Box className="size-8 text-gold" />
            <h2 className="mt-4 font-serif text-2xl sm:text-3xl">
              Homes with a 3D tour get more serious enquiries
            </h2>
            <p className="mt-3 max-w-xl text-white/75">
              Buyers walk through your home online before they call, so site
              visits come from people who already like the layout, including
              NRIs who can&apos;t visit in person.
            </p>
          </section>
        </div>

        <aside id="valuation" className="scroll-mt-28">
          <div className="card p-6 lg:sticky lg:top-32">
            <p className="font-serif text-2xl">Get a free valuation</p>
            <p className="mt-1 mb-5 text-sm text-muted">
              An advisor will call you within 24 hours. No obligation.
            </p>
            <LeadForm
              topic="valuation"
              showAddress
              defaultMessage="I'd like to sell / rent out my property. It is a … BHK, … sq ft carpet, on the … floor."
              submitLabel="Get my valuation"
            />
          </div>
        </aside>
      </div>
    </>
  );
}
