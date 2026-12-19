/** Listings that have an AI-generated exterior impression in public/images/renders/<slug>.jpg (made with Muse). */
const RENDERED = new Set([
  "palmgrove-whitefield-3bhk",
  "seabreeze-worli-4bhk-penthouse",
  "amaya-villas-sarjapur-4bhk",
  "baner-row-house-3bhk",
  "lakeview-heights-powai-3bhk",
  "skyline-greens-kharghar-2bhk",
  "bkc-grade-a-office-lease",
  "bhiwandi-grade-a-warehouse",
  "whitefield-independent-house-rent",
  "sarjapur-road-residential-plot",
  "hinjewadi-2bhk-tech-park",
  "golf-course-road-penthouse",
  "dwarka-expressway-3bhk-new-launch",
  "gurugram-high-street-showroom",
  "gachibowli-3bhk-rent",
  "kokapet-4bhk-sky-villa",
  "sector-150-noida-2bhk",
  "omr-1bhk-rent-chennai",
  "powai-2bhk-rent",
]);

export function renderFor(slug: string): string | undefined {
  return RENDERED.has(slug) ? `/images/renders/${slug}.jpg` : undefined;
}
