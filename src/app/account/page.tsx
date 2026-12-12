import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { AccountDashboard } from "@/components/account/AccountDashboard";

export const metadata: Metadata = {
  title: "Your account",
  robots: { index: false },
};

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Your account" crumbs={[{ label: "Account" }]} />
      <div className="container-x py-12">
        <AccountDashboard />
      </div>
    </>
  );
}
