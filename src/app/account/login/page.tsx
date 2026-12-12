import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/PageHeader";
import { AuthForms } from "@/components/account/AuthForms";

export const metadata: Metadata = {
  title: "Log in or create an account",
  robots: { index: false },
};

export default function LoginPage({
  searchParams,
}: PageProps<"/account/login">) {
  return (
    <>
      <PageHeader
        title="Your Aurelia account"
        crumbs={[{ label: "Account" }]}
        text="Keep your saved homes, searches and tracked values on every device, and see all your enquiries in one place."
      />
      <div className="container-x py-12">
        <Suspense
          fallback={
            <div className="card mx-auto h-96 max-w-md animate-pulse bg-cream" />
          }
        >
          <LoginForms searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function LoginForms({
  searchParams,
}: Pick<PageProps<"/account/login">, "searchParams">) {
  const e = (await searchParams).error;
  return <AuthForms error={typeof e === "string" ? e : undefined} />;
}
