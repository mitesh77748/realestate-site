import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/Reveal";

export function SectionHeading({
  eyebrow,
  title,
  text,
  link,
  light = false,
}: {
  eyebrow?: string;
  title: string;
  text?: string;
  link?: { href: string; label: string };
  light?: boolean;
}) {
  return (
    <Reveal className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className={`h-section mt-3 ${light ? "text-white" : ""}`}>
          {title}
        </h2>
        {text && (
          <p
            className={`mt-3 text-base leading-relaxed ${light ? "text-white/70" : "text-muted"}`}
          >
            {text}
          </p>
        )}
      </div>
      {link && (
        <Link
          href={link.href}
          className={`group inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold ${light ? "text-white" : "text-ink"}`}
        >
          {link.label}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </Reveal>
  );
}
