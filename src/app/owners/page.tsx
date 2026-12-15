import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/PageHeader";
import { OwnerCard } from "@/components/OwnerCard";
import { liveListings } from "@/lib/listings";

export const metadata: Metadata = {
  title: "Homes listed by owners",
  description:
    "Flats, houses, plots and shops posted by their owners and checked by the Aurelia Estates team.",
};

export default function OwnersPage() {
  return (
    <>
      <PageHeader
        title="Listed by owners"
        crumbs={[
          { href: "/properties", label: "Properties" },
          { label: "By owners" },
        ]}
        text="Homes posted directly by their owners. Our team checks every listing before it shows here, and arranges visits for you."
      >
        <Link href="/account/listings" className="btn btn-gold mt-6">
          Post your property free
        </Link>
      </PageHeader>
      <div className="container-x py-12">
        <Suspense
          fallback={
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="card aspect-[4/5] animate-pulse bg-cream"
                />
              ))}
            </div>
          }
        >
          <OwnerGrid />
        </Suspense>
      </div>
    </>
  );
}

async function OwnerGrid() {
  await connection();
  const list = await liveListings();
  if (!list.length)
    return (
      <div className="card p-10 text-center">
        <p className="font-serif text-2xl">No owner listings yet</p>
        <p className="mt-2 text-muted">
          Be the first: post your home in a few minutes, free.
        </p>
        <Link href="/account/listings" className="btn btn-primary mt-6">
          Post a property
        </Link>
      </div>
    );
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((l) => (
        <OwnerCard key={l.id} l={l} />
      ))}
    </div>
  );
}
