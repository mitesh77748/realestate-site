import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { ListingManager } from "@/components/account/ListingManager";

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
      </div>
    </>
  );
}
