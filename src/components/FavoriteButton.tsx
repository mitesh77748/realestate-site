"use client";

import { Heart } from "lucide-react";
import { toggleSaved, useSaved } from "@/lib/favorites";

export function FavoriteButton({
  slug,
  className = "",
}: {
  slug: string;
  className?: string;
}) {
  const saved = useSaved().includes(slug);
  return (
    <button
      data-gate="click"
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleSaved(slug);
      }}
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved" : "Save property"}
      className={`grid size-10 place-items-center rounded-full bg-white/95 shadow-card backdrop-blur transition hover:scale-105 ${className}`}
    >
      <Heart
        className={`size-[18px] ${saved ? "fill-gold text-gold" : "text-ink"}`}
      />
    </button>
  );
}
