import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { MyHomes } from "@/components/account/MyHomes";

export const metadata: Metadata = {
  title: "My visits and bookings",
  robots: { index: false },
};

export default function MyHomesPage() {
  return (
    <>
      <PageHeader
        title="My visits and bookings"
        crumbs={[
          { href: "/account", label: "Account" },
          { label: "My visits and bookings" },
        ]}
        text="Your site visits and every step of the home you're booking, kept up to date by our team."
      />
      <div className="container-x py-12">
        <MyHomes />
      </div>
    </>
  );
}
