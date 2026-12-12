import Link from "next/link";
import { SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="container-x flex flex-col items-center gap-4 py-28 text-center">
      <SearchX className="size-12 text-gold" />
      <p className="eyebrow">404</p>
      <h1 className="font-serif text-4xl">This page has moved or been sold</h1>
      <p className="max-w-md text-muted">The listing may no longer be available. Try a new search, or ask an advisor about similar homes.</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Link href="/properties" className="btn btn-primary">
          Search properties
        </Link>
        <Link href="/contact" className="btn btn-outline">
          Talk to an advisor
        </Link>
      </div>
    </div>
  );
}
