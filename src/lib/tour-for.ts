import { planFor } from "./plan-generator";
import { tourStyleFor } from "./tour-style";
import type { Property } from "./types";

/** Everything a listing says about itself, for spotting rooms, views and finishes. */
export const listingText = (p: Pick<Property, "title" | "summary" | "description" | "features">) =>
  [p.title, p.summary, ...p.description, ...p.features].join(" · ");

/** The listing with a floor plan that matches its own bedrooms, bathrooms, size and rooms. */
export function withPlan(p: Property): Property {
  const floorPlan = planFor({ type: p.type, beds: p.beds, baths: p.baths, sqft: p.sqft, text: listingText(p), floorPlan: p.floorPlan });
  return floorPlan === p.floorPlan ? p : { ...p, floorPlan };
}

/** How the home looks inside its 3D tour: furnishing, flooring, AC, and the view at its floor. */
export const tourStyleOf = (p: Property) =>
  tourStyleFor({ id: p.slug, type: p.type, furnishing: p.furnishing, floor: p.floor, text: listingText(p) });
