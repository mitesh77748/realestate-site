"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useSaved } from "@/lib/favorites";

/** Shows the cards (rendered on the server) whose slugs this browser has saved. */
export function SavedList({
  cards,
}: {
  cards: { slug: string; card: React.ReactNode }[];
}) {
  const saved = useSaved();
  const shown = cards.filter((c) => saved.includes(c.slug));

  if (shown.length === 0) {
    return (
      <div className="card flex flex-col items-center gap-3 px-6 py-20 text-center">
        <Heart className="size-10 text-gold" />
        <h2 className="font-serif text-2xl">No saved properties yet</h2>
        <p className="max-w-md text-muted">
          Tap the heart on any property to save it here. Your list stays on this
          device.
        </p>
        <Link href="/properties" className="btn btn-primary mt-2">
          Browse properties
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mb-6 text-sm text-muted">
        <span className="font-semibold text-ink">{shown.length}</span> saved{" "}
        {shown.length === 1 ? "property" : "properties"}
      </p>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((c) => (
          <div key={c.slug}>{c.card}</div>
        ))}
      </div>
    </>
  );
}
