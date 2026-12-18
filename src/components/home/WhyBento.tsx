import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BellRing, Box, Calculator, Headset, MessageCircle, ShieldCheck } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";

type Tile = {
  title: string;
  text: string;
  href: string;
  cta: string;
  icon: typeof Box;
  className?: string;
};

const small: Tile[] = [
  {
    title: "Updates on WhatsApp",
    text: "Site-visit bookings, offers and new homes, only if you say yes. Reply STOP any time.",
    href: "/account/login",
    cta: "Turn on",
    icon: MessageCircle,
  },
  {
    title: "Alerts for your search",
    text: "Save a search and we tell you the day a matching home is listed.",
    href: "/properties",
    cta: "Save a search",
    icon: BellRing,
  },
  {
    title: "RERA-registered projects",
    text: "New launches show their RERA details, so you can check before you pay anything.",
    href: "/projects",
    cta: "See projects",
    icon: ShieldCheck,
  },
  {
    title: "A real advisor, not a form",
    text: "Talk to a named advisor in your city, in person or on a video call.",
    href: "/agents",
    cta: "Meet advisors",
    icon: Headset,
  },
  {
    title: "Know your EMI first",
    text: "Work out the monthly payment before you fall in love with a home.",
    href: "/home-loan",
    cta: "EMI calculator",
    icon: Calculator,
  },
];

function SmallTile({ t }: { t: Tile }) {
  return (
    <Link
      href={t.href}
      className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white p-7 transition-shadow duration-300 hover:shadow-lift"
    >
      {/* soft gold glow that fades in on hover */}
      <span className="pointer-events-none absolute -top-16 -right-16 size-48 rounded-full bg-gold/15 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100" />
      <span className="grid size-11 place-items-center rounded-full bg-cream text-gold-dark">
        <t.icon className="size-5" />
      </span>
      <h3 className="mt-5 font-serif text-xl">{t.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{t.text}</p>
      <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold">
        {t.cta} <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </span>
    </Link>
  );
}

/** A bento grid of what makes the site different: one big feature tile and five small ones. */
export function WhyBento({ tourHref, tourImage }: { tourHref: string; tourImage: string }) {
  const wrap = "flex *:w-full";
  return (
    <section className="container-x py-20">
      <SectionHeading
        eyebrow="Why Aurelia"
        title="Everything you need before you decide"
        text="See the home properly, hear about the right ones first, and talk to someone who knows the area."
      />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Reveal className={`${wrap} md:col-span-2 lg:row-span-2`}>
          <Link
            href={tourHref}
            className="group relative isolate flex min-h-80 flex-col justify-end overflow-hidden rounded-3xl bg-ink p-8 text-white lg:min-h-[28rem]"
          >
            <Image
              src={tourImage}
              alt=""
              fill
              sizes="(min-width: 1024px) 66vw, 100vw"
              className="-z-10 object-cover opacity-80 transition-transform duration-700 group-hover:scale-105"
            />
            <span className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/50 to-transparent" />
            <span className="grid size-11 place-items-center rounded-full bg-white/15 text-gold backdrop-blur">
              <Box className="size-5" />
            </span>
            <h3 className="mt-4 max-w-md font-serif text-3xl leading-tight">Step inside before you visit</h3>
            <p className="mt-2 max-w-md text-white/75">
              Walk through the home in 3D, look around in 360° with real photos, and check every room before you book a site visit.
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-gold">
              Try a 3D tour <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </Link>
        </Reveal>
        {small.map((t, i) => (
          <Reveal key={t.title} delay={(i % 3) * 0.07} className={i === small.length - 1 ? `${wrap} md:col-span-2 lg:col-span-1` : wrap}>
            <SmallTile t={t} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
