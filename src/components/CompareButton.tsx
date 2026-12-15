"use client";

import { useState } from "react";
import { Scale } from "lucide-react";
import { MAX_COMPARE, toggleCompare, useCompare } from "@/lib/compare";

export function CompareButton({
  slug,
  className = "",
  withLabel = false,
}: {
  slug: string;
  className?: string;
  withLabel?: boolean;
}) {
  const on = useCompare().includes(slug);
  const [full, setFull] = useState(false);
  return (
    <button
      data-gate="click"
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const ok = toggleCompare(slug);
        setFull(!ok);
        if (!ok) setTimeout(() => setFull(false), 2500);
      }}
      aria-pressed={on}
      aria-label={on ? "Remove from compare" : "Add to compare"}
      title={
        full
          ? `You can compare up to ${MAX_COMPARE} homes`
          : on
            ? "Remove from compare"
            : "Compare"
      }
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-white/95 shadow-card backdrop-blur transition hover:scale-105 ${withLabel ? "h-10 px-4 text-sm font-semibold" : "size-10"} ${on ? "text-gold" : "text-ink"} ${className}`}
    >
      <Scale className="size-[18px]" />
      {withLabel &&
        (full ? `Max ${MAX_COMPARE}` : on ? "Comparing" : "Compare")}
    </button>
  );
}
