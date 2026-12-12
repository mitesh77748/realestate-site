"use client";

import Link from "next/link";
import { BellPlus, Check } from "lucide-react";
import { saveSearch, useSavedSearches } from "@/lib/saved-searches";

/** "Save this search": new matches show up with a "new" badge on the Saved page. */
export function SaveSearchButton({
  query,
  label,
  slugs,
}: {
  query: string;
  label: string;
  slugs: string[];
}) {
  const saved = useSavedSearches().some((s) => s.query === query);
  if (saved)
    return (
      <Link href="/saved#searches" className="btn btn-outline">
        <Check className="size-4 text-success" /> Search saved
      </Link>
    );
  return (
    <button
      type="button"
      className="btn btn-outline"
      onClick={() => saveSearch(query, label, slugs)}
    >
      <BellPlus className="size-4" /> Save this search
    </button>
  );
}
