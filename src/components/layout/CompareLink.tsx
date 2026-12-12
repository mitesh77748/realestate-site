"use client";

import Link from "next/link";
import { Scale } from "lucide-react";
import { useCompare } from "@/lib/compare";

export function CompareLink() {
  const list = useCompare();
  if (list.length === 0) return null;
  return (
    <Link
      href="/compare"
      className="relative grid size-10 place-items-center rounded-full border border-line hover:border-ink/30"
      aria-label={`Compare homes (${list.length})`}
    >
      <Scale className="size-[18px]" />
      <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-ink text-[10px] font-bold text-white">
        {list.length}
      </span>
    </Link>
  );
}
