/** Home loan maths, usable on the server and in the browser. */

export function monthlyPayment(loan: number, ratePct: number, years: number) {
  const n = years * 12;
  const r = ratePct / 100 / 12;
  if (loan <= 0 || n <= 0) return 0;
  if (r === 0) return loan / n;
  return (loan * r) / (1 - Math.pow(1 + r, -n));
}

/** RBI loan-to-value caps: 90% up to ₹30 L, 80% up to ₹75 L, 75% above. */
export function minDownPct(price: number) {
  if (price <= 3_000_000) return 10;
  if (price <= 7_500_000) return 20;
  return 25;
}
