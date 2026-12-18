import { Suspense } from "react";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { nav, site } from "@/lib/site";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { SavedLink } from "./SavedLink";
import { properties } from "@/data/properties";
import { CompareLink } from "./CompareLink";
import { AccountLink } from "./AccountLink";
import { TopFilterBar } from "./TopFilterBar";
import { areas } from "@/data/areas";

export function Header() {
  return (
    <header className="sticky top-0 z-40">
      <div className="hidden bg-ink text-xs text-white/75 md:block">
        <div className="container-x flex h-9 items-center justify-between">
          <p>{site.hours} · Site visits in person or in 3D</p>
          <div className="flex items-center gap-5">
            <a
              href={`tel:${site.phone.replace(/[^+\d]/g, "")}`}
              className="inline-flex items-center gap-1.5 hover:text-white"
            >
              <Phone className="size-3.5" /> {site.phone}
            </a>
            <a
              href={`mailto:${site.email}`}
              className="inline-flex items-center gap-1.5 hover:text-white"
            >
              <Mail className="size-3.5" /> {site.email}
            </a>
          </div>
        </div>
      </div>
      <div className="border-b border-line bg-white/90 backdrop-blur-md">
        <div className="container-x flex h-16 items-center justify-between gap-6">
          <Logo />
          <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Main">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-2.5 py-2 text-sm font-medium whitespace-nowrap text-ink/80 transition-colors hover:bg-cream hover:text-ink ${item.wide ? "hidden 2xl:inline-block" : ""}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <CompareLink />
            <SavedLink known={properties.map((p) => p.slug)} />
            <AccountLink />
            <Link
              href="/sell"
              className="btn btn-primary hidden whitespace-nowrap sm:inline-flex"
            >
              List your property
            </Link>
            <MobileMenu />
          </div>
        </div>
      </div>
      <Suspense fallback={null}>
        <TopFilterBar areaNames={areas.map((a) => a.name)} />
      </Suspense>
    </header>
  );
}
