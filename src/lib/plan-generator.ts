import type { FloorPlan, PropertyType, Room, RoomType } from "./types";

/**
 * Builds a floor plan for one home from its own details: bedrooms, bathrooms, carpet area and the
 * rooms its listing mentions (servant's room, study, utility, balconies, terrace, private pool…).
 * Each home's 3D tour and plan drawing then matches the listing instead of a shared sample plan.
 *
 * Layout (front door on the right-hand side of the passage):
 *
 *   z < 0   balconies / terrace / patio / pool
 *   row 1   living · dining · kitchen · utility · servant · study      (doors onto the passage)
 *   row 2   foyer & passage, full width
 *   row 3   bedroom · its bathroom · bedroom · … · common bathroom
 *
 * Villas, row houses and big houses get a second floor with more bedrooms around a landing.
 */

export type PlanSource = {
  type: PropertyType;
  beds: number;
  baths: number;
  /** Carpet area in square feet. */
  sqft: number;
  /** Features, summary and description, used to spot extra rooms. */
  text: string;
  /** A hand-drawn plan, kept when it already matches the home. */
  floorPlan?: FloorPlan;
};

const RESIDENTIAL: PropertyType[] = ["apartment", "penthouse", "villa", "house", "townhouse"];

type Cell = { id: string; name: string; type: RoomType; w: number; grow?: number; unit?: string };

const r2 = (n: number) => Math.round(n * 100) / 100;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Bedrooms (not counting a servant's room) and bathrooms (with powder rooms) in a plan. */
export function planCounts(plan: FloorPlan) {
  return {
    beds: plan.rooms.filter((r) => r.type === "bedroom" && !/servant|maid/i.test(r.name)).length,
    baths: plan.rooms.filter((r) => r.type === "bathroom" || r.type === "powder").length,
  };
}

/** The plan to show for a home, or undefined when it has none (land, or too little to go on). */
export function planFor(src: PlanSource): FloorPlan | undefined {
  if (!RESIDENTIAL.includes(src.type)) return src.floorPlan;
  if (src.floorPlan) {
    const c = planCounts(src.floorPlan);
    if (c.beds === src.beds && c.baths === src.baths) return src.floorPlan;
  }
  if (!(src.sqft > 150)) return src.floorPlan;
  return generatePlan(src);
}

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5 };

function balconyCount(text: string, beds: number) {
  const m = text.match(/\b(\d|one|two|three|four|five)\s+balcon/);
  if (m) return WORDS[m[1]] ?? Number(m[1]);
  return beds >= 3 ? 2 : 1;
}

/** Spreads `W - sum` over the cells by their grow weight (or the last cell) and places them left to right. */
function lay(cells: Cell[], W: number, z: number, d: number, level: number): Room[] {
  const sum = cells.reduce((s, c) => s + c.w, 0);
  const extra = Math.max(0, W - sum);
  const weights = cells.reduce((s, c) => s + (c.grow ?? 0), 0);
  let x = 0;
  return cells.map((c, i) => {
    const add = weights ? (extra * (c.grow ?? 0)) / weights : i === cells.length - 1 ? extra : 0;
    const w = c.w + add;
    const room: Room = { id: c.id, name: c.name, type: c.type, x, z, w, d, ...(level ? { level } : {}) };
    x += w;
    return room;
  });
}

const width = (cells: Cell[]) => cells.reduce((s, c) => s + c.w, 0);

export function generatePlan(src: PlanSource): FloorPlan {
  const text = src.text.toLowerCase();
  const has = (re: RegExp) => re.test(text);
  const type = src.type;
  const garden = type === "villa" || type === "house" || type === "townhouse";
  const beds = clamp(Math.round(src.beds) || 1, 1, 6);
  const baths = clamp(Math.round(src.baths) || 1, 1, beds + 2);
  const big = beds >= 3;
  const luxe = type === "penthouse" || type === "villa" || src.sqft > 3000;
  const twoLevels =
    garden && (type === "villa" || type === "townhouse" || beds >= 4 || has(/duplex|two[- ]storey|g\s*\+\s*1/));

  // ---- Bathrooms: attached to bedrooms first, then common ones ----
  let attached: number;
  let commons: number;
  if (baths > beds) {
    attached = beds;
    commons = baths - beds;
  } else if (beds === 1) {
    attached = 0;
    commons = 1;
  } else {
    attached = baths - 1;
    commons = 1;
  }
  commons = Math.min(commons, 2);

  // ---- Bedroom units (bedroom + its bathroom) ----
  const bedW = (i: number) => (i === 0 ? (luxe ? 4.6 : big ? 4.0 : 3.7) : luxe ? 4.0 : 3.3);
  const bathW = luxe ? 2.4 : 1.9;
  const units: Cell[][] = [];
  for (let i = 0; i < beds; i++) {
    const guest = twoLevels && i === beds - 1 && beds >= 3;
    const name = i === 0 ? (luxe ? "Master suite" : "Master bedroom") : guest ? "Guest bedroom" : `Bedroom ${i + 1}`;
    const unit: Cell[] = [{ id: `bed${i + 1}`, name, type: "bedroom", w: bedW(i), grow: 1 }];
    // master: bedroom → walk-in closet → bath, as in most luxury homes
    const closet = i === 0 && (luxe || has(/\bwalk-?in\b|dressing room/));
    if (closet) unit.push({ id: "closet1", name: "Walk-in closet", type: "closet", w: 1.8, unit: "bed1" });
    if (i < attached)
      unit.push({
        id: `bath${i + 1}`,
        name: i === 0 ? "Master bath" : `Bathroom ${i + 1}`,
        type: "bathroom",
        w: bathW,
        unit: closet ? "closet1" : `bed${i + 1}`,
      });
    units.push(unit);
  }
  const commonCells: Cell[] = [];
  for (let i = 0; i < commons; i++)
    commonCells.push(
      i === 0
        ? { id: "common", name: "Common bathroom", type: "bathroom", w: 1.9 }
        : { id: "powder", name: "Powder room", type: "powder", w: 1.6 },
    );

  // ---- Public rooms (row 1) ----
  const row1: Cell[] = [
    { id: "living", name: beds >= 2 ? "Living room" : "Living & dining", type: "living", w: luxe ? 5.5 : 4.2, grow: 3 },
  ];
  if (beds >= 2) row1.push({ id: "dining", name: "Dining", type: "dining", w: luxe ? 4 : 3, grow: 1 });
  row1.push({ id: "kitchen", name: has(/modular kitchen|fitted kitchen/) ? "Modular kitchen" : "Kitchen", type: "kitchen", w: luxe ? 3.8 : big ? 3.2 : 2.8, grow: 0.5 });
  if (beds >= 2 || has(/utility|wash area|washing machine/))
    row1.push({ id: "utility", name: "Utility", type: "laundry", w: 1.6 });
  if (has(/servant|maid|staff room|domestic help/))
    row1.push({ id: "servant", name: "Servant's room", type: "bedroom", w: 2.6 });
  if (has(/home theat(re|er)|media room/)) row1.push({ id: "theatre", name: "Home theatre", type: "lounge", w: 4 });
  if (has(/\bstudy\b|home office|work from home/)) row1.push({ id: "study", name: "Study", type: "office", w: 2.8 });

  const D1 = luxe ? 5.6 : big ? 4.8 : 4.4;
  const D2 = 1.4;
  const D3 = luxe ? 4.6 : big ? 4.0 : 3.7;

  // ---- Decide what goes on each floor ----
  let ground3: Cell[] = [];
  const upper1: Cell[] = [];
  const upper3: Cell[] = [];
  let ground1 = row1;
  if (!twoLevels) {
    ground3 = [...units.flat(), ...commonCells];
  } else {
    const upperUnits = [...units];
    const guest = beds >= 3 ? upperUnits.pop()! : undefined;
    if (guest) ground3.push(...guest);
    const upperNeedsBath = upperUnits.some((u) => u.length === 1);
    const upperCommon = upperNeedsBath && commonCells[0] ? [commonCells[0]] : [];
    const groundCommon = commonCells.filter((c) => !upperCommon.includes(c));
    ground3.push(...groundCommon.map((c) => (c.id === "common" ? { ...c, name: "Guest bathroom" } : c)));
    if (!ground3.some((c) => c.type === "bedroom")) {
      // no guest bedroom downstairs: the study (or a family lounge) sits there instead
      const study = ground1.find((c) => c.id === "study");
      if (study) ground1 = ground1.filter((c) => c !== study);
      ground3.unshift(study ? { ...study, grow: 1 } : { id: "family", name: "Family lounge", type: "lounge", w: 4, grow: 1 });
    }
    // balance the upstairs bedrooms over the two rows
    for (const u of upperUnits) (width(upper1) <= width(upper3) ? upper1 : upper3).push(...u);
    upper3.push(...upperCommon);
    if (!upper1.length) upper1.push({ id: "upperlounge", name: "Family lounge", type: "lounge", w: 4, grow: 1 });
    if (!upper3.length) upper3.push({ id: "upperstudy", name: "Study", type: "office", w: 3, grow: 1 });
  }

  const W = Math.max(width(ground1), width(ground3), width(upper1), width(upper3), 7);

  const rooms: Room[] = [
    ...lay(ground1, W, 0, D1, 0),
    { id: "passage", name: has(/private lift/) ? "Private lift lobby" : garden ? "Entrance hall" : "Foyer & passage", type: "hall", x: 0, z: D1, w: W, d: D2 },
    ...lay(ground3, W, D1 + D2, D3, 0),
  ];
  if (twoLevels) {
    rooms.push(
      ...lay(upper1, W, 0, D1, 1),
      { id: "landing", name: "Landing", type: "hall", level: 1, x: 0, z: D1, w: W, d: D2 },
      ...lay(upper3, W, D1 + D2, D3, 1),
    );
  }

  const byId = new Map(rooms.map((r) => [r.id, r]));
  const doors: [string, string][] = [];
  const open: [string, string][] = [];
  const allCells = [...ground1, ...ground3, ...upper1, ...upper3];
  for (const c of allCells) {
    const room = byId.get(c.id)!;
    const hub = (room.level ?? 0) === 1 ? "landing" : "passage";
    if (c.unit) doors.push([c.unit, c.id]);
    else if (c.id === "utility") doors.push(["kitchen", "utility"]);
    else if (c.id === "dining") open.push(["living", "dining"]);
    else doors.push([hub, c.id]);
  }

  // ---- Outside spaces ----
  const outdoor: Room[] = [];
  const span = (ids: string[]) => {
    const rs = ids.map((id) => byId.get(id)).filter((r): r is Room => Boolean(r));
    if (!rs.length) return undefined;
    const x = Math.min(...rs.map((r) => r.x));
    return { x, w: Math.max(...rs.map((r) => r.x + r.w)) - x };
  };
  const doorTo = (outId: string) => {
    const out = outdoor.find((o) => o.id === outId)!;
    // the row-1 room with the longest wall onto it
    const best = rooms
      .filter((r) => (r.level ?? 0) === (out.level ?? 0) && r.z === 0 && r.type !== "bathroom")
      .map((r) => ({ r, len: Math.min(r.x + r.w, out.x + out.w) - Math.max(r.x, out.x) }))
      .sort((a, b) => b.len - a.len)[0];
    if (best && best.len > 1) doors.push([best.r.id, outId]);
  };
  const wantPool = has(/plunge pool|private pool|pool deck|own pool|swimming pool in the/);

  if (type === "penthouse" || has(/sky (deck|terrace)|private terrace|own terrace|sq ?ft terrace|terrace garden of its own/)) {
    const poolW = wantPool ? Math.min(6, W * 0.35) : 0;
    outdoor.push({ id: "terrace", name: type === "penthouse" ? "Sky terrace" : "Terrace", type: "terrace", x: 0, z: -3.8, w: W - poolW, d: 3.8 });
    doors.push(["living", "terrace"]);
    if (byId.has("dining")) doors.push(["dining", "terrace"]);
    if (poolW) {
      outdoor.push({ id: "pool", name: "Plunge pool", type: "pool", x: W - poolW, z: -3.8, w: poolW, d: 3.8 });
      doorTo("pool");
    }
  } else if (garden) {
    const lawn = span(["living", "dining"])!;
    outdoor.push({ id: "patio", name: "Garden patio", type: "terrace", x: lawn.x, z: -3.5, w: lawn.w, d: 3.5 });
    doors.push(["living", "patio"]);
    if (wantPool && W - lawn.w >= 4) {
      outdoor.push({ id: "pool", name: "Pool deck", type: "pool", x: lawn.w, z: -3.5, w: W - lawn.w, d: 3.5 });
      doorTo("pool");
    }
  } else {
    const n = balconyCount(text, beds);
    const living = span(["living", "dining"])!;
    outdoor.push({ id: "balcony1", name: "Balcony", type: "balcony", x: living.x, z: -1.6, w: living.w, d: 1.6 });
    doors.push(["living", "balcony1"]);
    if (n >= 2) {
      const back = span(["kitchen", "utility"]);
      if (back) {
        outdoor.push({ id: "balcony2", name: byId.has("utility") ? "Utility balcony" : "Balcony 2", type: "balcony", x: back.x, z: -1.3, w: back.w, d: 1.3 });
        doorTo("balcony2");
      }
    }
    if (n >= 3) {
      const master = byId.get("bed1")!;
      outdoor.push({ id: "balcony3", name: "Master balcony", type: "balcony", x: master.x, z: master.z + master.d, w: master.w, d: 1.4 });
      doors.push(["bed1", "balcony3"]);
    }
  }
  if (twoLevels) {
    const up = rooms.find((r) => r.level === 1 && r.z === 0 && r.type === "bedroom");
    if (up) {
      outdoor.push({ id: "upbalcony", name: "Balcony", type: "balcony", level: 1, x: up.x, z: -1.6, w: up.w, d: 1.6 });
      doors.push([up.id, "upbalcony"]);
    }
  }

  // ---- Scale to the home's carpet area ----
  const indoor = W * (D1 + D2 + D3) * (twoLevels ? 2 : 1);
  const target = (src.sqft / 10.764) * (garden ? 0.9 : 1);
  const f = clamp(Math.sqrt(target / indoor), 0.8, 1.35);
  // scale the corners (not the sizes) so neighbouring rooms stay exactly flush
  const all = [...rooms, ...outdoor].map((r) => {
    const x = r2(r.x * f);
    const z = r2(r.z * f);
    return { ...r, x, z, w: r2(r2((r.x + r.w) * f) - x), d: r2(r2((r.z + r.d) * f) - z) };
  });

  return {
    setting: garden ? "garden" : "apartment",
    levels: twoLevels ? ["Ground floor", "First floor"] : [type === "penthouse" ? "Penthouse" : "Home"],
    entrance: "passage",
    entranceSide: "right",
    rooms: all,
    doors,
    open,
  };
}
