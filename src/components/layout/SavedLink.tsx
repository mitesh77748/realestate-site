"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Heart } from "lucide-react";
import { setSaved, useSaved } from "@/lib/favorites";

/**
 * Heart in the header with the number of saved homes. Homes that are no longer on the site
 * (removed or renamed listings) are dropped, so the number always matches the Saved page.
 */
export function SavedLink({ known }: { known: string[] }) {
  const all = useSaved();
  const saved = all.filter((s) => known.includes(s));

  useEffect(() => {
    if (saved.length !== all.length) setSaved(saved);
  }, [all, saved]);

  return (
    <Link
      href="/saved"
      className="relative grid size-10 place-items-center rounded-full border border-line hover:border-ink/30"
      aria-label={`Saved properties (${saved.length})`}
    >
      <Heart
        className={`size-[18px] ${saved.length ? "fill-gold text-gold" : ""}`}
      />
      {saved.length > 0 && (
        <span
          key={saved.length}
          className="absolute -top-1 -right-1 grid size-5 animate-[pop_.3s_ease-out] place-items-center rounded-full bg-gold text-[10px] font-bold text-white"
        >
          {saved.length}
        </span>
      )}
    </Link>
  );
}
