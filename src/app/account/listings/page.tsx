import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { ListingManager } from "@/components/account/ListingManager";
import { IncomingDeals } from "@/components/account/IncomingDeals";

export const metadata: Metadata = {
  title: "My listings",
  robots: { index: false },
};

export default function MyListingsPage() {
  return (
    <>
      <PageHeader
        title="My listings"
        crumbs={[
          { href: "/account", label: "Account" },
          { label: "My listings" },
        ]}
        text="Post your flat, house, plot or shop for free. Our team checks every listing before it goes live."
      />
      <div className="container-x py-12">
        <ListingManager />
        <section className="mt-14">
          <h2 className="mb-4 font-serif text-2xl">Offers and applications</h2>
          <IncomingDeals empty="When buyers make offers or tenants apply for your listings, they appear here." />
        </section>
      </div>
    </>
  );
}
