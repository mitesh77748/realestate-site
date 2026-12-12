import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { PropertyCard } from "@/components/PropertyCard";
import { SavedList } from "@/components/SavedList";
import { properties } from "@/data/properties";

export const metadata: Metadata = {
  title: "Saved properties",
  robots: { index: false },
};

export default function SavedPage() {
  return (
    <>
      <PageHeader title="Saved properties" crumbs={[{ label: "Saved" }]} text="Homes you've shortlisted. Compare them, then book site visits together." />
      <div className="container-x py-12">
        <SavedList cards={properties.map((p) => ({ slug: p.slug, card: <PropertyCard p={p} /> }))} />
      </div>
    </>
  );
}
