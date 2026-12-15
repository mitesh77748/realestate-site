import type { Metadata } from "next";
import Link from "next/link";
import { EmiCalculator } from "@/components/MortgageCalculator";
import { AffordCalculator } from "@/components/AffordCalculator";
import { LoanApplication } from "@/components/LoanApplication";

export const metadata: Metadata = {
  title: "Home loan EMI & affordability calculator",
  description:
    "Work out your monthly home loan EMI in rupees, and see how much you need for the down payment.",
};

/** Sample figures for the layout. Replace with rates the client gets from partner banks. */
const banks = [
  {
    bank: "Partner Bank A (sample)",
    rate: "8.35% – 9.50%",
    fee: "0.35% (max ₹10,000)",
    maxTenure: "30 years",
  },
  {
    bank: "Partner Bank B (sample)",
    rate: "8.40% – 9.65%",
    fee: "0.50%",
    maxTenure: "30 years",
  },
  {
    bank: "Partner Housing Finance C (sample)",
    rate: "8.50% – 10.25%",
    fee: "₹5,000 flat",
    maxTenure: "25 years",
  },
  {
    bank: "Partner Bank D (sample)",
    rate: "8.70% – 10.10%",
    fee: "0.25%",
    maxTenure: "30 years",
  },
];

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
          <h1 className="mt-3 font-serif text-3xl sm:text-4xl">
            Home loan EMI calculator
          </h1>
          <p className="mt-3 max-w-2xl text-muted">
            Move the sliders to see your monthly EMI, the loan amount and the
            total interest you&apos;ll pay.
          </p>
        </div>
      </div>
      <div className="container-x space-y-16 py-12">
        <div className="card p-6 sm:p-8">
          <EmiCalculator initialPrice={10_000_000} />
        </div>
        <section id="afford" className="scroll-mt-28">
          <h2 className="h-section text-2xl sm:text-3xl">
            How much can I afford?
          </h2>
          <p className="mt-2 max-w-2xl text-muted">
            Enter your take-home pay and savings. We work out the biggest loan a
            bank is likely to give and the home price that fits.
          </p>
          <div className="card mt-6 p-6 sm:p-8">
            <AffordCalculator />
          </div>
        </section>
        <section>
          <h2 className="h-section text-2xl sm:text-3xl">
            Home loan rates from our partner banks
          </h2>
          <p className="mt-2 text-sm text-muted">
            Sample rates for illustration. Your advisor will get you live offers
            from partner banks.
          </p>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-line">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-cream text-left">
                <tr>
                  {[
                    "Lender",
                    "Interest rate",
                    "Processing fee",
                    "Longest tenure",
                  ].map((h) => (
                    <th key={h} className="p-4 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {banks.map((b) => (
                  <tr key={b.bank} className="border-t border-line">
                    <td className="p-4 font-medium">{b.bank}</td>
                    <td className="p-4">{b.rate}</td>
                    <td className="p-4">{b.fee}</td>
                    <td className="p-4">{b.maxTenure}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Link href="/contact" className="btn btn-primary mt-6">
            Get loan offers from an advisor
          </Link>
        </section>
        <section id="apply" className="scroll-mt-28">
          <h2 className="h-section text-2xl sm:text-3xl">
            Apply for a home loan
          </h2>
          <p className="mt-2 mb-6 text-muted">
            We compare offers from partner banks for you. Free, and it
            doesn&apos;t affect your credit score until you choose a bank.
          </p>
          <LoanApplication />
        </section>
        <section>
          <h2 className="h-section text-2xl sm:text-3xl">Before you apply</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            {tips.map((t) => (
              <div key={t.title} className="card p-6">
                <h3 className="font-serif text-xl">{t.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/80">
                  {t.text}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
