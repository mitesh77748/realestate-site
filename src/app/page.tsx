import { PropertyCard } from "@/components/PropertyCard";
import { properties } from "@/data/properties";
import { site } from "@/lib/site";

export default function Home() {
  return (
    <div className="container-x py-16">
      <p className="eyebrow">{site.name}</p>
      <h1 className="h-display mt-3">{site.tagline}</h1>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {properties.map((p, i) => (
          <PropertyCard key={p.slug} p={p} priority={i < 3} />
        ))}
      </div>
    </div>
  );
}
