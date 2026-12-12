import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { PropertyCard } from "@/components/PropertyCard";
import { SavedList } from "@/components/SavedList";
import { SavedSearches } from "@/components/SavedSearches";
import { TrackedHomes } from "@/components/TrackedHomes";
import { properties } from "@/data/properties";

export const metadata: Metadata = {
  title: "Saved properties",
  robots: { index: false },
};

export default function SavedPage() {
  return (
    <>
      <PageHeader
        title="Saved"
        crumbs={[{ label: "Saved" }]}
        text="Homes you've shortlisted. Compare them, then book site visits together."
      />
      <div className="container-x py-12">
        <SavedList
          cards={properties.map((p) => ({
            slug: p.slug,
            card: <PropertyCard p={p} />,
          }))}
        />
        <section id="searches" className="mt-16 scroll-mt-28">
          <h2 className="h-section mb-6 text-2xl sm:text-3xl">
            Saved searches
          </h2>
          <SavedSearches />
        </section>
        <section id="tracked" className="mt-16 scroll-mt-28">
          <h2 className="h-section mb-6 text-2xl sm:text-3xl">
            Homes you track
          </h2>
          <TrackedHomes />
        </section>
      </div>
    </>
  );
}
