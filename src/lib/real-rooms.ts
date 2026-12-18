import type { PanoHotspot, PanoRoom, PanoTour } from "./panoramas";
import { photoUrl, type ListingPano } from "./listing-types";
import type { FurnishLevel, ViewKind } from "./tour-style";
import type { RoomType } from "./types";

/**
 * Real 360° photos of real rooms, matched to each home's own rooms.
 *
 * Every photo here is a real, camera-shot equirectangular panorama from Poly Haven, released
 * CC0 (https://polyhaven.com/license). They are rooms *like* the listing's, chosen by room type,
 * furnishing and view, never photos of the listing itself, so the tour is always labelled as such.
 * When a listing has its own 360° photos (`panoTour`), those are shown instead.
 */

type Exit = { u: number; v: number; kind: "door" | "outside" | "kitchen" };
type Photo = {
  file: string;
  /** Room types it can stand in for, with the direction to face first in each. */
  as: Partial<Record<RoomType, number>>;
  furnish: FurnishLevel[];
  /** Doorways and openings visible in the photo, where the arrows to other rooms go. */
  exits: Exit[];
  /** Fits homes with this view or style better. */
  likes?: (ViewKind | "villa" | "flat")[];
  /** Shot high up a building (balconies and terraces of flats on upper floors). */
  high?: boolean;
};

const LIVING: RoomType[] = ["living", "lounge", "dining"];
const at = (types: RoomType[], start: number) => Object.fromEntries(types.map((t) => [t, start]));

const PHOTOS: Photo[] = [
  // ---- Bare, never-lived-in flats (split ACs, laminate floors) ----
  {
    file: "small-empty-room-1",
    as: { ...at(["bedroom", ...LIVING, "office", "workspace"], 0.58) },
    furnish: ["unfurnished", "semi"],
    exits: [
      { u: 0.04, v: 0.54, kind: "door" },
      { u: 0.585, v: 0.53, kind: "outside" },
    ],
    likes: ["flat", "city", "hills"],
  },
  {
    file: "small-empty-room-3",
    as: { ...at(["bedroom", ...LIVING], 0.45) },
    furnish: ["unfurnished", "semi"],
    exits: [
      { u: 0.04, v: 0.55, kind: "door" },
      { u: 0.58, v: 0.56, kind: "outside" },
    ],
    likes: ["flat"],
  },
  {
    file: "small-empty-room-4",
    as: { ...at(["bedroom", ...LIVING], 0.59) },
    furnish: ["unfurnished", "semi"],
    exits: [
      { u: 0.165, v: 0.55, kind: "door" },
      { u: 0.59, v: 0.54, kind: "outside" },
    ],
    likes: ["flat", "city"],
  },
  {
    file: "lebombo",
    as: { ...at(LIVING, 0.6), hall: 0.42 },
    furnish: ["unfurnished"],
    exits: [
      { u: 0.07, v: 0.56, kind: "kitchen" },
      { u: 0.34, v: 0.56, kind: "door" },
      { u: 0.455, v: 0.56, kind: "door" },
      { u: 0.17, v: 0.57, kind: "door" },
      { u: 0.6, v: 0.56, kind: "outside" },
    ],
    likes: ["villa", "garden"],
  },
  {
    file: "small-empty-house",
    as: { ...at(LIVING, 0.5), hall: 0.5, kitchen: 0.08 },
    furnish: ["unfurnished", "semi"],
    exits: [
      { u: 0.1, v: 0.57, kind: "kitchen" },
      { u: 0.21, v: 0.57, kind: "door" },
      { u: 0.835, v: 0.57, kind: "door" },
      { u: 0.92, v: 0.57, kind: "door" },
      { u: 0.52, v: 0.56, kind: "outside" },
    ],
    likes: ["villa", "garden"],
  },
  {
    file: "unfinished-office",
    as: { ...at(["office", "workspace", "meeting", "reception", "shop"], 0.45) },
    furnish: ["unfurnished", "semi"],
    exits: [
      { u: 0.155, v: 0.56, kind: "door" },
      { u: 0.6, v: 0.55, kind: "outside" },
    ],
  },
  // ---- Semi-furnished: light, sparse ----
  {
    file: "brown-photostudio-04",
    as: { ...at(LIVING, 0.56), kitchen: 0.9 },
    furnish: ["semi"],
    exits: [
      { u: 0.335, v: 0.55, kind: "door" },
      { u: 0.9, v: 0.57, kind: "kitchen" },
      { u: 0.56, v: 0.55, kind: "outside" },
    ],
    likes: ["flat", "city"],
  },
  // ---- Furnished living rooms ----
  {
    file: "cayley-interior",
    as: { ...at(LIVING, 0.47), hall: 0.47 },
    furnish: ["full", "semi"],
    exits: [
      { u: 0.055, v: 0.52, kind: "kitchen" },
      { u: 0.985, v: 0.56, kind: "door" },
    ],
    likes: ["flat", "sea", "lake", "city"],
  },
  {
    file: "reading-room",
    as: { ...at(LIVING, 0.62), hall: 0.17 },
    furnish: ["full"],
    exits: [
      { u: 0.25, v: 0.55, kind: "door" },
      { u: 0.53, v: 0.56, kind: "door" },
      { u: 0.17, v: 0.53, kind: "door" },
      { u: 0.09, v: 0.53, kind: "door" },
      { u: 0.59, v: 0.53, kind: "outside" },
    ],
    likes: ["flat", "city", "hills"],
  },
  {
    file: "lythwood-lounge",
    as: { ...at(LIVING, 0.66), hall: 0.66 },
    furnish: ["full"],
    exits: [
      { u: 0.15, v: 0.56, kind: "door" },
      { u: 0.397, v: 0.53, kind: "door" },
    ],
    likes: ["villa", "garden", "golf"],
  },
  {
    file: "wooden-lounge",
    as: { ...at(["lounge", "living"], 0.45) },
    furnish: ["full"],
    exits: [
      { u: 0.12, v: 0.56, kind: "door" },
      { u: 0.87, v: 0.56, kind: "door" },
    ],
    likes: ["villa", "golf", "hills"],
  },
  // ---- Kitchens ----
  {
    file: "kiara-interior",
    as: { kitchen: 0.6, dining: 0.6 },
    furnish: ["full", "semi"],
    exits: [
      { u: 0.975, v: 0.55, kind: "door" },
      { u: 0.21, v: 0.52, kind: "door" },
    ],
  },
  // ---- Furnished bedrooms ----
  {
    file: "hotel-room",
    as: { bedroom: 0.8 },
    furnish: ["full"],
    exits: [
      { u: 0.13, v: 0.52, kind: "door" },
      { u: 0.965, v: 0.55, kind: "door" },
    ],
    likes: ["flat", "city"],
  },
  {
    file: "relax-inn-seaview-suite",
    as: { bedroom: 0.72 },
    furnish: ["full"],
    exits: [
      { u: 0.99, v: 0.55, kind: "door" },
      { u: 0.585, v: 0.55, kind: "outside" },
    ],
    likes: ["sea", "lake", "hills", "golf"],
  },
  {
    file: "lythwood-room",
    as: { bedroom: 0.62 },
    furnish: ["full"],
    exits: [
      { u: 0.183, v: 0.52, kind: "door" },
      { u: 0.27, v: 0.5, kind: "door" },
    ],
    likes: ["villa", "garden"],
  },
  // ---- Bathrooms (fitted in every furnishing) ----
  {
    file: "en-suite",
    as: { bathroom: 0.56, powder: 0.56 },
    furnish: ["unfurnished", "semi", "full"],
    exits: [{ u: 0.565, v: 0.55, kind: "door" }],
  },
  {
    file: "modern-bathroom",
    as: { bathroom: 0.52, powder: 0.52 },
    furnish: ["unfurnished", "semi", "full"],
    exits: [{ u: 0.815, v: 0.55, kind: "door" }],
    likes: ["villa"],
  },
  {
    file: "bathroom",
    as: { bathroom: 0.45, powder: 0.45 },
    furnish: ["unfurnished", "semi", "full"],
    exits: [{ u: 0.745, v: 0.5, kind: "door" }],
  },
  // ---- Outdoors: ground-floor verandas and terraces ----
  {
    file: "veranda",
    as: { terrace: 0.52, balcony: 0.52 },
    furnish: ["unfurnished", "semi", "full"],
    exits: [
      { u: 0.07, v: 0.55, kind: "door" },
      { u: 0.955, v: 0.55, kind: "door" },
    ],
    likes: ["villa", "garden", "golf", "hills"],
  },
  {
    file: "sundowner-deck",
    as: { terrace: 0.5 },
    furnish: ["semi", "full"],
    exits: [{ u: 0.27, v: 0.58, kind: "door" }],
    likes: ["sea", "lake"],
  },
  {
    file: "illovo-beach-balcony",
    as: { balcony: 0.75, terrace: 0.75 },
    furnish: ["unfurnished", "semi", "full"],
    exits: [{ u: 0.3, v: 0.56, kind: "door" }],
    likes: ["sea", "lake", "hills", "garden", "flat"],
    high: true,
  },
  {
    file: "hotel-rooftop-balcony",
    as: { terrace: 0.75, balcony: 0.75 },
    furnish: ["unfurnished", "semi", "full"],
    exits: [{ u: 0.26, v: 0.56, kind: "door" }],
    likes: ["city", "sea", "golf", "flat"],
    high: true,
  },
  // ---- Offices ----
  {
    file: "poly-haven-studio",
    as: { ...at(["office", "workspace", "meeting", "reception"], 0.3) },
    furnish: ["full", "semi"],
    exits: [{ u: 0.58, v: 0.55, kind: "door" }],
  },
];

export type RealRoomInput = {
  id: string;
  name: string;
  type: RoomType;
  level: number;
  /** Other rooms this one opens into (doors and open-plan gaps). */
  links: string[];
};

const OUTSIDE: RoomType[] = ["balcony", "terrace"];

/**
 * Builds a 360° photo tour for a home from real photos of similar rooms: one photo per room,
 * picked by room type, furnishing and view, with arrows on the photo's own doorways leading
 * to the rooms that door would lead to in this home.
 */
export function realRoomTour(
  rooms: RealRoomInput[],
  o: { furnish: FurnishLevel; view: ViewKind; storey: number; villa: boolean; seed: number },
  /** The home's own 360° photos, by room id: always used before any similar photo. */
  own: ListingPano[] = [],
): PanoTour {
  const mine = new Map(own.map((p) => [p.room, p]));
  const style = o.villa ? "villa" : "flat";
  // Balconies of upper-floor flats only get photos shot high up a building.
  const highUp = !o.villa && o.storey > 1;
  const used = new Map<string, number>();
  const picks = new Map<string, { photo: Photo; start: number }>();
  // Dining that opens into a living room is the same space: one photo covers both.
  const merged = new Map<string, string>();
  for (const r of rooms) {
    if (r.type !== "dining" || mine.has(r.id)) continue;
    const living = rooms.find((x) => x.type === "living" && x.level === r.level && x.links.includes(r.id));
    if (living) merged.set(r.id, living.id);
  }

  let n = o.seed;
  for (const r of rooms) {
    if (merged.has(r.id) || mine.has(r.id)) continue;
    const fits = PHOTOS.filter(
      (p) =>
        p.as[r.type] !== undefined &&
        p.furnish.includes(o.furnish) &&
        (!OUTSIDE.includes(r.type) || Boolean(p.high) === highUp),
    );
    if (!fits.length) continue;
    const score = (p: Photo) =>
      (p.likes?.includes(o.view) ? 2 : 0) + (p.likes?.includes(style) ? 1 : 0) - (used.get(p.file) ?? 0) * 3;
    const best = Math.max(...fits.map(score));
    const top = fits.filter((p) => score(p) === best);
    n = (n * 9301 + 49297) % 233280;
    const photo = top[n % top.length];
    used.set(photo.file, (used.get(photo.file) ?? 0) + 1);
    picks.set(r.id, { photo, start: photo.as[r.type]! });
  }

  const target = (id: string) => merged.get(id) ?? id;
  const typeOf = (id: string) => rooms.find((x) => x.id === id)?.type;
  const result: PanoRoom[] = [];
  const shown = (id: string) => picks.has(id) || mine.has(id);
  for (const r of rooms) {
    const photo = mine.get(r.id);
    if (photo) {
      // a real photo of this very room, with the doors its owner marked
      result.push({
        id: r.id,
        name: r.name,
        src: photoUrl(photo.photo),
        preview: photoUrl(photo.preview),
        start: photo.start,
        hotspots: photo.doors.map((d) => ({ ...d, to: target(d.to) })).filter((d) => d.to !== r.id && shown(d.to)),
        sample: false,
      });
      continue;
    }
    const pick = picks.get(r.id);
    if (!pick) continue;
    // where this room leads, including through a dining area merged into it
    const own = [r.id, ...[...merged].filter(([, to]) => to === r.id).map(([from]) => from)];
    const to = [
      ...new Set(
        own
          .flatMap((id) => rooms.find((x) => x.id === id)?.links ?? [])
          .map(target)
          .filter((id) => id !== r.id && shown(id)),
      ),
    ];
    const free = [...pick.photo.exits];
    const take = (kind: Exit["kind"] | null) => {
      const i = kind ? free.findIndex((e) => e.kind === kind) : free.findIndex((e) => e.kind !== "outside");
      return i < 0 ? undefined : free.splice(i, 1)[0];
    };
    const hotspots: PanoHotspot[] = [];
    // outdoors through the glass door, the kitchen through the kitchen opening, then other doors
    const order = [...to].sort((a, b) => rank(typeOf(a)) - rank(typeOf(b)));
    for (const id of order) {
      const t = typeOf(id);
      const exit =
        (t && OUTSIDE.includes(t) ? take("outside") : t === "kitchen" ? take("kitchen") : undefined) ?? take(null);
      if (exit) hotspots.push({ to: id, u: exit.u, v: exit.v });
    }
    result.push({
      id: r.id,
      name: r.name,
      src: `/tours/${pick.photo.file}.jpg`,
      preview: `/tours/${pick.photo.file}-preview.jpg`,
      start: pick.start,
      hotspots,
      sample: true,
    });
  }
  // the visit starts in the living room
  const first = result.findIndex((p) => ["living", "lounge"].includes(typeOf(p.id) ?? "bedroom"));
  if (first > 0) result.unshift(...result.splice(first, 1));
  return { rooms: result, sample: result.some((p) => p.sample) };
}

const rank = (t?: RoomType) => (t && OUTSIDE.includes(t) ? 0 : t === "kitchen" ? 1 : 2);
