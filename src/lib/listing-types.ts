import type { PropertyType, Purpose } from "@/lib/types";

/** A home posted by its owner from the website. Reviewed by the team before it goes live. */
export type OwnerListing = {
  id: string;
  owner: string;
  ownerName: string;
  status: "draft" | "pending" | "live" | "rejected" | "closed";
  /** Why it was sent back (shown to the owner). */
  note?: string;
  title: string;
  purpose: Purpose;
  type: PropertyType;
  area: string;
  address: string;
  price: number;
  beds: number;
  baths: number;
  sqft: number;
  floor: string;
  facing: string;
  furnishing: string;
  possession: string;
  description: string;
  photos: string[];
  /** Real 360° photos of the home, one per room of its floor plan. */
  panos?: ListingPano[];
  /** "owner" = posted by the owner; "team" = added by the Aurelia team (new projects, resale stock). */
  source?: "owner" | "team";
  /** New-project details (team listings). */
  builder?: string;
  rera?: string;
  launch?: boolean;
  createdAt: string;
  updatedAt: string;
};

/** One room's 360° photo (2:1 equirectangular), where to face first, and where its doors lead. */
export type ListingPano = {
  /** Room id in the home's floor plan. */
  room: string;
  photo: string;
  preview: string;
  start: number;
  doors: { to: string; u: number; v: number }[];
};

export const FURNISHING = ["Unfurnished", "Semi-furnished", "Fully furnished"];
export const FACING = [
  "East",
  "North",
  "North-East",
  "West",
  "South",
  "North-West",
  "South-East",
  "South-West",
];
export const POSSESSION = [
  "Ready to move",
  "Within 6 months",
  "Within 1 year",
  "Under construction",
];
export const MAX_PHOTOS = 8;

export const photoUrl = (name: string) => `/api/uploads/${name}`;

export const statusText: Record<OwnerListing["status"], string> = {
  draft: "Draft",
  pending: "In review",
  live: "Live",
  rejected: "Needs changes",
  closed: "Closed",
};

/** Columns for CSV import and export, in order. */
export const CSV_COLUMNS = [
  "id",
  "status",
  "title",
  "purpose",
  "type",
  "area",
  "address",
  "price",
  "beds",
  "baths",
  "sqft",
  "floor",
  "facing",
  "furnishing",
  "possession",
  "description",
  "ownerName",
  "builder",
  "rera",
  "launch",
  "createdAt",
] as const;

/** "Building, Locality, City" without repeating a name the owner already typed in the address. */
export function placeLine(address: string, ...names: (string | undefined)[]) {
  const parts = [address.trim()];
  for (const n of names)
    if (n && !parts.join(" ").toLowerCase().includes(n.toLowerCase()))
      parts.push(n);
  return parts.filter(Boolean).join(", ");
}
