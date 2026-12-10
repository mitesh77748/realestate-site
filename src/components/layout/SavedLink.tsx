"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useSaved } from "@/lib/favorites";

export function SavedLink() {
  const saved = useSaved();
  return (
    <Link
      href="/saved"
      className="relative grid size-10 place-items-center rounded-full border border-line hover:border-ink/30"
      aria-label={`Saved properties (${saved.length})`}
    >
      <Heart className="size-[18px]" />
      {saved.length > 0 && (
        <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-gold text-[10px] font-bold text-white">
          {saved.length}
        </span>
      )}
    </Link>
  );
}
