import Link from "next/link";
import { site } from "@/lib/site";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-2.5"
      aria-label={`${site.name} home`}
    >
      <span
        className={`grid size-9 place-items-center rounded-full border font-serif text-lg ${
          light ? "border-white/40 text-white" : "border-ink/15 text-ink"
        }`}
      >
        {site.shortName.charAt(0)}
      </span>
      <span className="leading-none">
        <span
          className={`block font-serif text-xl tracking-tight ${light ? "text-white" : "text-ink"}`}
        >
          {site.shortName}
        </span>
        <span className="block text-[9px] font-semibold tracking-[0.35em] text-gold uppercase">
          Estates
        </span>
      </span>
    </Link>
  );
}
