import { connection } from "next/server";
import { OwnerCard } from "@/components/OwnerCard";
import { asProperty } from "@/lib/alerts";
import { liveListings } from "@/lib/listings";
import { searchProperties, type SearchFilters } from "@/lib/search";

/**
 * Homes published from the website (new projects added by the team, and owners' listings) that
 * match the current search. Read on every request, so a new project shows the moment it goes live.
 */
export async function JustListed({
  filters,
  title = "Just listed",
}: {
  filters: SearchFilters;
  title?: string;
}) {
  await connection();
  const live = await liveListings();
  const keep = new Set(
    searchProperties(filters, live.map(asProperty)).map((p) => p.slug),
  );
  const list = live.filter((l) => keep.has(`o-${l.id}`));
  if (!list.length) return null;
  return (
    <section className="mt-8">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="font-serif text-2xl">{title}</h2>
        <span className="text-sm text-muted">
          {list.length} new on the website
        </span>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.slice(0, 9).map((l) => (
          <OwnerCard key={l.id} l={l} />
        ))}
      </div>
    </section>
  );
}
