import type { PropertyType } from "./types";

/**
 * How one home looks inside its 3D tour, read from the listing: how furnished it is, the
 * flooring, air-conditioning and fans, and what you see from the windows (sea, lake, golf
 * course, hills or city) at its real floor height.
 */

export type FurnishLevel = "unfurnished" | "semi" | "full";
export type ViewKind = "sea" | "lake" | "golf" | "hills" | "city" | "garden";

export type TourStyle = {
  furnishing: FurnishLevel;
  /** True when the listing says how it is furnished (else "semi" is a guess). */
  listed: boolean;
  ac: "none" | "split" | "vrv";
  fans: boolean;
  floor: "marble" | "tile" | "wood";
  view: ViewKind;
  /** Floor number the home is on (0 = ground). */
  storey: number;
  /** Keeps the neighbourhood the same on every visit. */
  seed: number;
};

export const furnishLabels: Record<FurnishLevel, string> = {
  unfurnished: "Unfurnished",
  semi: "Semi-furnished",
  full: "Fully furnished",
};

/** What each level includes, in the words buyers in India use. */
export const furnishIncludes: Record<FurnishLevel, string> = {
  unfurnished: "bare rooms with the kitchen platform, sink and bathroom fittings",
  semi: "wardrobes, a modular kitchen, fans and lights",
  full: "beds, sofas, dining table, appliances and décor, ready to move in",
};

export const viewLabels: Record<ViewKind, string> = {
  sea: "sea view",
  lake: "lake view",
  golf: "golf-course view",
  hills: "hill view",
  city: "city view",
  garden: "garden",
};

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** "18 of 32" → 18, "Choice of 4th–28th" → 16, "Ground" → 0. */
export function storeyOf(floor: string | undefined, type: PropertyType) {
  const garden = type === "villa" || type === "house" || type === "townhouse";
  if (garden) return 0;
  const f = (floor ?? "").toLowerCase();
  if (/ground|^g\b/.test(f)) return 0;
  const nums = [...f.matchAll(/\d+/g)].map((m) => Number(m[0]));
  const range = /choice|between/.test(f) || /\d+\s*(st|nd|rd|th)?\s*(–|-|to)\s*\d+/.test(f);
  if (range && nums.length >= 2) return Math.round((nums[0] + nums[1]) / 2);
  if (nums.length) return nums[0];
  return type === "penthouse" ? 30 : 8;
}

export function tourStyleFor(src: {
  id: string;
  type: PropertyType;
  furnishing?: string;
  floor?: string;
  text: string;
}): TourStyle {
  const t = src.text.toLowerCase();
  const f = (src.furnishing ?? "").toLowerCase();
  const furnishing: FurnishLevel = f.startsWith("fully") || f === "furnished" ? "full" : f.startsWith("semi") ? "semi" : f.startsWith("un") ? "unfurnished" : "semi";
  const garden = src.type === "villa" || src.type === "house" || src.type === "townhouse";
  const ac = /\bvrv\b|vrf|central(ised|ized)? (air|ac)|ducted/.test(t)
    ? "vrv"
    : /\bacs?\b|air[- ]?condition|split ac/.test(t) || furnishing === "full"
      ? "split"
      : "none";
  const luxe = src.type === "penthouse" || src.type === "villa";
  const floor = /marble/.test(t)
    ? "marble"
    : /wood(en)? floor|hardwood|engineered wood|laminate/.test(t)
      ? "wood"
      : /vitrified|tile/.test(t)
        ? "tile"
        : luxe
          ? "marble"
          : "tile";
  const view: ViewKind = /sea[- ]?(facing|view|front)|arabian sea|ocean|bay view/.test(t)
    ? "sea"
    : /lake/.test(t)
      ? "lake"
      : /golf/.test(t)
        ? "golf"
        : /hill|valley|forest|green belt/.test(t)
          ? "hills"
          : garden
            ? "garden"
            : "city";
  return {
    furnishing,
    listed: Boolean(src.furnishing),
    ac,
    fans: ac !== "vrv",
    floor,
    view,
    storey: storeyOf(src.floor, src.type),
    seed: hash(src.id),
  };
}
