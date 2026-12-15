import { getArea, cityOf } from "@/data/areas";
import { market } from "@/data/market";
import { formatCompactMoney, typeLabels } from "@/lib/format";
import type { OwnerListing } from "@/lib/listing-types";

type Fields = Pick<
  OwnerListing,
  | "purpose"
  | "type"
  | "area"
  | "beds"
  | "baths"
  | "sqft"
  | "floor"
  | "facing"
  | "furnishing"
  | "possession"
  | "price"
>;

/**
 * Writes a listing title and description from the details the owner filled in. Plain templates,
 * no AI service: nothing leaves the browser, and nothing is invented beyond the locality facts we hold.
 */
export function writeListing(f: Fields) {
  const area = getArea(f.area);
  const city = cityOf(f.area)?.name ?? "";
  const kind = typeLabels[f.type] ?? "Home";
  const home = ["land", "office", "retail", "warehouse"].includes(f.type);
  const size = f.beds && !home ? `${f.beds} BHK ` : "";
  const where = area ? `${area.name}${city ? `, ${city}` : ""}` : city;
  const title = `${size}${kind} in ${where}`.trim();

  const lines: string[] = [];
  const first = [
    `A ${f.furnishing ? f.furnishing.toLowerCase() + " " : ""}${size}${kind.toLowerCase()}`,
    f.sqft
      ? ` with ${f.sqft.toLocaleString("en-IN")} sq ft of carpet area`
      : "",
    where ? ` in ${where}` : "",
    f.purpose === "rent"
      ? `, available to rent at ${formatCompactMoney(f.price)} a month.`
      : `, for sale at ${formatCompactMoney(f.price)}.`,
  ].join("");
  lines.push(first);

  const detail: string[] = [];
  if (f.floor) detail.push(`is on floor ${f.floor}`);
  if (f.facing) detail.push(`faces ${f.facing.toLowerCase()}`);
  if (f.baths) detail.push(`has ${f.baths} bathroom${f.baths > 1 ? "s" : ""}`);
  if (detail.length)
    lines.push(
      `It ${detail.length > 1 ? `${detail.slice(0, -1).join(", ")} and ${detail.at(-1)}` : detail[0]}.`,
    );
  if (f.possession)
    lines.push(
      f.possession === "Ready to move"
        ? "Ready to move in."
        : `Possession: ${f.possession.toLowerCase()}.`,
    );

  const m = market[f.area];
  if (m && area)
    lines.push(
      `${area.name} is known for ${m.highlights.slice(0, 2).join(" and ").replace(/\.$/, "")}.`,
    );
  lines.push("Call or book a visit to see it in person.");
  return { title, description: lines.join(" ") };
}
