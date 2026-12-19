import type { FloorPlan, PropertyType, Room } from "./types";
import type { TourStyle } from "./tour-style";

/**
 * What the walkthrough (public/walkthrough/index.html) needs to build one listing: its rooms in
 * the order a visit walks through them, the finishes, the view, and the building it sits in.
 * Everything comes from the listing; nothing is invented beyond what the listing says.
 */
export type WalkSpec = {
  type: PropertyType;
  title: string;
  setting: FloorPlan["setting"] | "none";
  rooms: { type: Room["type"]; name: string; w: number; d: number; level: number }[];
  levels: string[];
  floor: TourStyle["floor"];
  furnishing: TourStyle["furnishing"];
  ac: TourStyle["ac"];
  fans: boolean;
  view: TourStyle["view"];
  /** Floor the home is on (0 = ground) and how many floors the building has. */
  storey: number;
  floors: number;
  beds: number;
  baths: number;
  sqft: number;
  seed: number;
};

/** "18 of 32" → 32, "Choice of 4th–28th" → 28, a house → its own levels. */
function buildingFloors(floor: string | undefined, type: PropertyType, storey: number, levels: number) {
  if (type === "villa" || type === "house" || type === "townhouse") return Math.max(2, levels);
  if (type === "warehouse") return 1;
  const nums = [...(floor ?? "").matchAll(/\d+/g)].map((m) => Number(m[0]));
  const of = (floor ?? "").match(/of\s*(\d+)/i);
  if (of) return Number(of[1]);
  if (nums.length) return Math.max(...nums) + 2;
  if (type === "retail") return 3;
  return Math.max(storey + 2, type === "penthouse" ? 32 : 14);
}

/** Rooms in walking order: from the entrance, room to room through the doors, floor by floor. */
function walkOrder(plan: FloorPlan): Room[] {
  const byId = new Map(plan.rooms.map((r) => [r.id, r]));
  const links = new Map<string, string[]>();
  for (const [a, b] of [...plan.doors, ...(plan.open ?? [])]) {
    links.set(a, [...(links.get(a) ?? []), b]);
    links.set(b, [...(links.get(b) ?? []), a]);
  }
  const rank: Record<string, number> = { hall: 0, reception: 0, living: 1, lounge: 2, dining: 3, kitchen: 4, laundry: 5, bedroom: 6, closet: 7, bathroom: 8, powder: 8, office: 6, balcony: 9, terrace: 9, pool: 10, garage: 11 };
  const seen = new Set<string>();
  const out: Room[] = [];
  const levels = [...new Set(plan.rooms.map((r) => r.level ?? 0))].sort((a, b) => a - b);
  for (const lvl of levels) {
    const first = lvl === 0 ? byId.get(plan.entrance) : plan.rooms.find((r) => (r.level ?? 0) === lvl && r.type === "hall") ?? plan.rooms.find((r) => (r.level ?? 0) === lvl);
    // Depth first, so a bathroom, closet or balcony comes right after the room it opens from.
    const visit = (r: Room) => {
      if (seen.has(r.id)) return;
      seen.add(r.id);
      out.push(r);
      (links.get(r.id) ?? [])
        .map((id) => byId.get(id)!)
        .filter((x) => x && (x.level ?? 0) === lvl)
        .sort((a, b) => (rank[a.type] ?? 5) - (rank[b.type] ?? 5))
        .forEach(visit);
    };
    if (first) visit(first);
    for (const r of plan.rooms) if ((r.level ?? 0) === lvl) visit(r);
  }
  // Tiny stores and shafts are not worth walking into.
  return out.filter((r) => r.w * r.d >= 2 || r.type === "powder");
}

/** Shops, offices and warehouses without a drawn plan get the rooms such a space always has. */
function commercialRooms(type: PropertyType, sqft: number): WalkSpec["rooms"] {
  const m2 = sqft * 0.0929;
  if (type === "warehouse") return [
    { type: "reception", name: "Gate office", w: 5, d: 4, level: 0 },
    { type: "warehouse", name: "Storage hall", w: 14, d: 14, level: 0 },
    { type: "warehouse", name: "Loading docks", w: 14, d: 10, level: 0 },
  ];
  if (type === "retail") return [
    { type: "shop", name: "Shop floor", w: Math.min(10, Math.sqrt(m2)), d: 8, level: 0 },
    { type: "shop", name: "Display", w: Math.min(10, Math.sqrt(m2)), d: 6, level: 0 },
    { type: "storage", name: "Back store", w: 5, d: 3.5, level: 0 },
  ];
  return [
    { type: "reception", name: "Reception", w: 6, d: 4.5, level: 0 },
    { type: "workspace", name: "Open workspace", w: 8.5, d: 7.5, level: 0 },
    { type: "meeting", name: "Meeting room", w: 5, d: 4.5, level: 0 },
    { type: "office", name: "Cabin", w: 4, d: 3.6, level: 0 },
  ];
}

export function walkSpecFor(p: {
  slug: string;
  type: PropertyType;
  title: string;
  floorPlan?: FloorPlan;
  floor?: string;
  beds: number;
  baths: number;
  sqft: number;
}, style: TourStyle | undefined): WalkSpec | undefined {
  if (p.type === "land") return undefined;
  const plan = p.floorPlan;
  const rooms = plan
    ? walkOrder(plan).map((r) => ({ type: r.type, name: r.name, w: +r.w.toFixed(2), d: +r.d.toFixed(2), level: r.level ?? 0 }))
    : commercialRooms(p.type, p.sqft);
  if (!rooms.length) return undefined;
  const storey = style?.storey ?? 0;
  const levels = plan?.levels ?? ["Ground floor"];
  return {
    type: p.type,
    title: p.title,
    setting: plan?.setting ?? "none",
    rooms: rooms.slice(0, 14),
    levels,
    floor: style?.floor ?? "tile",
    furnishing: style?.furnishing ?? (p.type === "office" ? "full" : "unfurnished"),
    ac: style?.ac ?? "split",
    fans: style?.fans ?? true,
    view: style?.view ?? "city",
    storey,
    floors: buildingFloors(p.floor, p.type, storey, levels.length),
    beds: p.beds,
    baths: p.baths,
    sqft: p.sqft,
    seed: style?.seed ?? 7,
  };
}

/** The address of the walkthrough page for one listing; `view` picks inside or outside. */
export const walkUrl = (spec: WalkSpec, view: "inside" | "outside") =>
  `/walkthrough/index.html?embed=1&mode=${view}#spec=${encodeURIComponent(JSON.stringify(spec))}`;
