import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { Notifications } from "@/components/account/Notifications";

export const metadata: Metadata = {
  title: "Notifications",
  robots: { index: false },
};

export default function NotificationsPage() {
  return (
    <>
      <PageHeader
        title="Notifications"
        crumbs={[
          { href: "/account", label: "Account" },
          { label: "Notifications" },
        ]}
      />
      <div className="container-x py-12">
        <Notifications />
      </div>
    </>
  );
}
