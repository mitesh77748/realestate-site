import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { site } from "@/lib/site";
import { Logo } from "./Logo";

const columns = [
  {
    title: "Explore",
    links: [
      { href: "/properties?purpose=sale", label: "Homes for sale" },
      { href: "/properties?purpose=rent", label: "Homes for rent" },
      { href: "/projects", label: "New projects" },
      { href: "/properties?category=commercial", label: "Commercial" },
      { href: "/properties?category=land", label: "Plots" },
      { href: "/properties?tour=3d", label: "3D home tours" },
    ],
  },
  {
    title: "Services",
    links: [
      { href: "/sell", label: "Sell or rent out your property" },
      { href: "/valuation", label: "Instant valuation" },
      { href: "/areas", label: "Locality guides" },
      { href: "/compare", label: "Compare homes" },
      { href: "/owners", label: "Listed by owners" },
      { href: "/account/listings", label: "Post your property" },
      { href: "/home-loan", label: "Home loan EMI calculator" },
      { href: "/agents", label: "Find an advisor" },
      { href: "/contact", label: "Contact us" },
    ],
  },
];

async function CopyrightYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}

export function Footer() {
  return (
    <footer className="mt-24 bg-ink text-white/75">
      <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="space-y-5">
          <Logo light />
          <p className="max-w-sm text-sm leading-relaxed">{site.description}</p>
          <div className="flex flex-wrap gap-2">
            {site.social.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-white/20 px-3 py-1 text-xs font-medium hover:border-white/50 hover:text-white"
              >
                {s.label}
              </a>
            ))}
          </div>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h3 className="mb-4 text-sm font-semibold text-white">
              {col.title}
            </h3>
            <ul className="space-y-2.5 text-sm">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <h3 className="mb-4 text-sm font-semibold text-white">
            Visit our office
          </h3>
          <ul className="space-y-3 text-sm">
            <li className="flex gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-gold" />{" "}
              {site.address}
            </li>
            <li className="flex gap-2.5">
              <Phone className="mt-0.5 size-4 shrink-0 text-gold" />
              <a
                href={`tel:${site.phone.replace(/[^+\d]/g, "")}`}
                className="hover:text-white"
              >
                {site.phone}
              </a>
            </li>
            <li className="flex gap-2.5">
              <Mail className="mt-0.5 size-4 shrink-0 text-gold" />
              <a href={`mailto:${site.email}`} className="hover:text-white">
                {site.email}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <CopyrightYear /> {site.name}. All rights reserved. Prices, RERA
            numbers and listings shown are sample data.
          </p>
          <p>Listing photos: Unsplash. Sample 360° photos: Poly Haven (CC0).</p>
        </div>
      </div>
    </footer>
  );
}
