import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { StaffDashboard } from "@/components/account/StaffDashboard";

export const metadata: Metadata = {
  title: "Team workspace",
  robots: { index: false },
};

export default function StaffPage() {
  return (
    <>
      <PageHeader
        title="Team workspace"
        crumbs={[{ href: "/account", label: "Account" }, { label: "Team workspace" }]}
        text="Site visits, bookings and new projects. Visit changes are sent to Auto Appy CRM, and changes made in the CRM show here."
      />
      <div className="container-x py-12">
        <StaffDashboard />
      </div>
    </>
  );
}
