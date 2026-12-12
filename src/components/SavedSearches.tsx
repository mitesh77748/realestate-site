"use client";

import Link from "next/link";
import { Search, Trash2 } from "lucide-react";
import { markSeen, removeSearch, useSavedSearches } from "@/lib/saved-searches";
import { parseFilters, searchProperties } from "@/lib/search";

/** Searches saved in this browser, with how many homes match now and how many are new. */
export function SavedSearches() {
  const searches = useSavedSearches();
  if (searches.length === 0)
    return (
      <p className="card p-6 text-sm text-muted">
        <Search className="mr-2 inline size-4 text-gold" />
        No saved searches yet. On the{" "}
        <Link href="/properties" className="font-semibold text-ink underline">
          listings page
        </Link>
        , set your filters and press “Save this search”. New homes that match
        will be marked here.
      </p>
    );
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {searches.map((s) => {
        const params = Object.fromEntries(new URLSearchParams(s.query));
        const results = searchProperties(parseFilters(params));
        const fresh = results.filter((p) => !s.seen.includes(p.slug));
        return (
          <li
            key={s.id}
            className="card flex items-start justify-between gap-4 p-5"
          >
            <div>
              <Link
                href={`/properties${s.query}`}
                onClick={() =>
                  markSeen(
                    s.id,
                    results.map((p) => p.slug),
                  )
                }
                className="font-serif text-lg hover:underline"
              >
                {s.label}
              </Link>
              <p className="mt-1 text-sm text-muted">
                {results.length}{" "}
                {results.length === 1 ? "home matches" : "homes match"}
                {fresh.length > 0 && (
                  <span className="ml-2 rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold text-white">
                    {fresh.length} new
                  </span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => removeSearch(s.id)}
              aria-label={`Delete saved search ${s.label}`}
              className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-muted hover:text-ink"
            >
              <Trash2 className="size-4" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
