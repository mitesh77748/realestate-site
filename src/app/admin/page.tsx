import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { AdminDashboard } from "@/components/account/AdminDashboard";

export const metadata: Metadata = {
  title: "Team dashboard",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <>
      <PageHeader
        title="Team dashboard"
        crumbs={[
          { href: "/account", label: "Account" },
          { label: "Team dashboard" },
        ]}
      />
      <div className="container-x py-12">
        <AdminDashboard />
      </div>
    </>
  );
}
