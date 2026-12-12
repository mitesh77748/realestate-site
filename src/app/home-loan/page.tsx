import type { Metadata } from "next";
import Link from "next/link";
import { EmiCalculator } from "@/components/MortgageCalculator";

export const metadata: Metadata = {
  title: "Home loan EMI calculator",
  description: "Work out your monthly home loan EMI in rupees, and see how much you need for the down payment.",
};

const tips = [
  {
    title: "Down payment",
    text: "Banks lend up to 90% of the property value for homes up to ₹30 lakh, 80% up to ₹75 lakh and 75% above that. Plan the rest, plus stamp duty and registration, from your savings.",
  },
  {
    title: "Documents you'll need",
    text: "PAN, Aadhaar, the last 3–6 months' salary slips or 2 years' ITR, bank statements, and the property papers: sale agreement, RERA registration and approved plan.",
  },
  {
    title: "Fixed or floating rate",
    text: "Most home loans in India are floating and linked to the RBI repo rate, so your EMI or tenure can change. Compare the spread over the benchmark, not only the headline rate.",
  },
  {
    title: "Tax benefits",
    text: "Interest and principal on a home loan may qualify for deductions under the Income Tax Act, depending on the tax regime you choose. Check with a tax adviser.",
  },
];

export default function HomeLoanPage() {
  return (
    <>
      <div className="border-b border-line bg-cream">
        <div className="container-x py-10">
          <nav className="text-xs text-muted" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-ink">
              Home
            </Link>{" "}
            / <span className="text-ink">Home loan</span>
          </nav>
          <h1 className="mt-3 font-serif text-3xl sm:text-4xl">Home loan EMI calculator</h1>
          <p className="mt-3 max-w-2xl text-muted">Move the sliders to see your monthly EMI, the loan amount and the total interest you&apos;ll pay.</p>
        </div>
      </div>
      <div className="container-x space-y-16 py-12">
        <div className="card p-6 sm:p-8">
          <EmiCalculator initialPrice={10_000_000} />
        </div>
        <section>
          <h2 className="h-section text-2xl sm:text-3xl">Before you apply</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            {tips.map((t) => (
              <div key={t.title} className="card p-6">
                <h3 className="font-serif text-xl">{t.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/80">{t.text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
