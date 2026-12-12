import type { Metadata } from "next";
import { LeadForm } from "@/components/LeadForm";
import { PageHeader } from "@/components/PageHeader";
import { ValuationTool } from "@/components/ValuationTool";

export const metadata: Metadata = {
  title: "Instant property valuation",
  description:
    "Get an instant price estimate for your flat, villa, office or plot, see why, and track its value over time.",
};

export default function ValuationPage() {
  return (
    <>
      <PageHeader
        title="What is my property worth?"
        crumbs={[
          { href: "/sell", label: "Sell" },
          { label: "Instant valuation" },
        ]}
        text="Answer a few questions for an instant estimate, see what moves the price, and track the value over time. For an exact price, a local advisor checks recent deals in your society."
      />
      <div className="container-x space-y-16 py-12">
        <div className="card p-6 sm:p-8">
          <ValuationTool />
        </div>
        <section
          id="advisor"
          className="scroll-mt-28 grid gap-8 lg:grid-cols-2"
        >
          <div>
            <h2 className="h-section text-2xl sm:text-3xl">
              Get an exact valuation from a local advisor
            </h2>
            <p className="mt-3 text-muted">
              Free, within 24 hours. We compare registered deals in your society
              and locality and visit if needed.
            </p>
          </div>
          <div className="card p-6">
            <LeadForm
              topic="valuation"
              showAddress
              submitLabel="Ask for my valuation"
            />
          </div>
        </section>
      </div>
    </>
  );
}
