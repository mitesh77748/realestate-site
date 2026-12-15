/**
 * Turns a FloorPlan (rooms as rectangles) into wall runs with doors and windows.
 * Pure maths, no Three.js: used by both the 3D tour and the 2D floor plan drawing.
 */
import type { FloorPlan, Room, RoomType } from "./types";

export const WALL_HEIGHT = 2.8;
export const WALL_THICKNESS = 0.15;
export const LEVEL_HEIGHT = 3.1;
export const DOOR_HEIGHT = 2.15;

const OUTDOOR: RoomType[] = ["terrace", "balcony", "pool"];
const EPS = 0.01;

export type Side = "back" | "front" | "left" | "right";

export type Opening = {
  kind: "door" | "glass-door" | "entrance" | "window";
  /** Centre position along the run. */
  center: number;
  width: number;
  /** Window sill height (windows only). */
  sill?: number;
};

export type WallRun = {
  /** "h" runs along x at z = coord; "v" runs along z at x = coord. */
  orient: "h" | "v";
  coord: number;
  from: number;
  to: number;
  /** Indoor rooms on either side (1 = outside wall, 2 = inside wall). */
  rooms: string[];
  /** Outdoor area (terrace, pool, balcony) on the other side, if any. */
  outdoor?: string;
  exterior: boolean;
  openings: Opening[];
  /** Whether the run should be extended to close a corner at each end. */
  extendStart: boolean;
  extendEnd: boolean;
};

export type RoomSideInfo = {
  side: Side;
  length: number;
  solid: number;
  doors: number;
  windows: number;
};

export const isOutdoor = (r: Pick<Room, "type">) => OUTDOOR.includes(r.type);
export const roomLevel = (r: Pick<Room, "level">) => r.level ?? 0;

type Edge = {
  orient: "h" | "v";
  coord: number;
  from: number;
  to: number;
  room: string;
  outdoor: boolean;
};

function edgesOf(r: Room, outdoor: boolean): Edge[] {
  return [
    { orient: "h", coord: r.z, from: r.x, to: r.x + r.w, room: r.id, outdoor },
    {
      orient: "h",
      coord: r.z + r.d,
      from: r.x,
      to: r.x + r.w,
      room: r.id,
      outdoor,
    },
    { orient: "v", coord: r.x, from: r.z, to: r.z + r.d, room: r.id, outdoor },
    {
      orient: "v",
      coord: r.x + r.w,
      from: r.z,
      to: r.z + r.d,
      room: r.id,
      outdoor,
    },
  ];
}

/** Which side of `room` a run sits on. */
export function sideOf(
  run: Pick<WallRun, "orient" | "coord">,
  room: Room,
): Side {
  if (run.orient === "h")
    return Math.abs(run.coord - room.z) < EPS ? "back" : "front";
  return Math.abs(run.coord - room.x) < EPS ? "left" : "right";
}

const pairKey = (a: string, b: string) => [a, b].sort().join("+");

export function computeWalls(
  plan: FloorPlan,
  level: number,
  sillHeight = 0.9,
): WallRun[] {
  const onLevel = plan.rooms.filter((r) => roomLevel(r) === level);
  const byId = new Map(onLevel.map((r) => [r.id, r]));
  const openPairs = new Set((plan.open ?? []).map(([a, b]) => pairKey(a, b)));

  // 1. Group every room edge by the line it lies on.
  const groups = new Map<string, Edge[]>();
  for (const r of onLevel) {
    for (const e of edgesOf(r, isOutdoor(r))) {
      const key = `${e.orient}:${Math.round(e.coord * 100)}`;
      (groups.get(key) ?? groups.set(key, []).get(key)!).push(e);
    }
  }

  // 2. Split each line into pieces and see which rooms touch each piece.
  const runs: WallRun[] = [];
  for (const edges of groups.values()) {
    const points = [
      ...new Set(
        edges
          .flatMap((e) => [e.from, e.to])
          .map((n) => Math.round(n * 1000) / 1000),
      ),
    ].sort((a, b) => a - b);
    let current: WallRun | null = null;
    let currentKey = "";
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      if (b - a < EPS) continue;
      const covering = edges.filter(
        (e) => e.from <= a + EPS && e.to >= b - EPS,
      );
      const indoor = [
        ...new Set(covering.filter((e) => !e.outdoor).map((e) => e.room)),
      ];
      const outdoor = covering.find((e) => e.outdoor)?.room;
      const skip =
        indoor.length === 0 ||
        (indoor.length === 2 && openPairs.has(pairKey(indoor[0], indoor[1])));
      const key = skip
        ? ""
        : `${[...indoor].sort().join("+")}|${outdoor ?? ""}`;
      if (current && key === currentKey && Math.abs(current.to - a) < EPS) {
        current.to = b;
        continue;
      }
      if (current) runs.push(current);
      current = null;
      currentKey = key;
      if (skip) continue;
      current = {
        orient: edges[0].orient,
        coord: edges[0].coord,
        from: a,
        to: b,
        rooms: indoor,
        outdoor: indoor.length === 1 ? outdoor : undefined,
        exterior: indoor.length === 1,
        openings: [],
        extendStart: true,
        extendEnd: true,
      };
    }
    if (current) runs.push(current);
  }

  // 3. Doors between rooms (and glass doors onto terraces).
  const len = (r: WallRun) => r.to - r.from;
  for (const [a, b] of plan.doors) {
    const ra = byId.get(a);
    const rb = byId.get(b);
    if (!ra || !rb) continue;
    const aOut = isOutdoor(ra);
    const bOut = isOutdoor(rb);
    if (aOut && bOut) continue;
    const candidates = runs.filter((r) => {
      if (aOut || bOut) {
        const inner = aOut ? b : a;
        const outer = aOut ? a : b;
        return (
          r.rooms.length === 1 && r.rooms[0] === inner && r.outdoor === outer
        );
      }
      return r.rooms.length === 2 && r.rooms.includes(a) && r.rooms.includes(b);
    });
    const run = candidates.sort((x, y) => len(y) - len(x))[0];
    if (!run || len(run) < 0.8) continue;
    const glass = aOut || bOut;
    const width = glass
      ? Math.min(2.6, Math.max(0.9, len(run) * 0.55))
      : Math.min(0.95, len(run) - 0.15);
    run.openings.push({
      kind: glass ? "glass-door" : "door",
      center: (run.from + run.to) / 2,
      width,
    });
  }

  // 4. Front door.
  const entrance = byId.get(plan.entrance);
  if (entrance) {
    const wanted = plan.entranceSide ?? "front";
    const outside = runs.filter(
      (r) =>
        r.exterior &&
        !r.outdoor &&
        r.rooms[0] === entrance.id &&
        r.openings.length === 0,
    );
    const pick =
      outside
        .filter((r) => sideOf(r, entrance) === wanted)
        .sort((x, y) => len(y) - len(x))[0] ??
      outside.sort((x, y) => len(y) - len(x))[0];
    if (pick && len(pick) >= 0.9) {
      pick.openings.push({
        kind: "entrance",
        center: (pick.from + pick.to) / 2,
        width: Math.min(1.2, len(pick) - 0.2),
      });
    }
  }

  // 5. Windows on the remaining outside walls. A living room that already opens onto a
  // balcony through a glass door keeps its other outside wall solid: that is the TV wall.
  const glassLit = new Set(
    runs.filter((r) => r.openings.some((o) => o.kind === "glass-door")).flatMap((r) => r.rooms),
  );
  for (const run of runs) {
    if (!run.exterior || run.outdoor || run.openings.length > 0) continue;
    const room = byId.get(run.rooms[0]);
    const l = len(run);
    if (!room || l < 1.4) continue;
    if (room.type === "living" && glassLit.has(room.id)) continue;
    const small = [
      "bathroom",
      "powder",
      "closet",
      "laundry",
      "storage",
      "garage",
    ].includes(room.type);
    const shop = room.type === "shop";
    const count = shop ? 1 : Math.max(1, Math.round(l / 5));
    const slot = l / count;
    for (let i = 0; i < count; i++) {
      const width = shop
        ? l * 0.8
        : small
          ? Math.min(0.9, slot * 0.4)
          : Math.min(2.4, slot * 0.55);
      run.openings.push({
        kind: "window",
        center: run.from + slot * (i + 0.5),
        width,
        sill: shop ? 0.15 : small ? 1.3 : sillHeight,
      });
    }
  }

  // 6. Close corners: extend a run's ends only where no collinear run continues it.
  for (const run of runs) {
    if (run.orient !== "h") {
      run.extendStart = false;
      run.extendEnd = false;
      continue;
    }
    const neighbours = runs.filter(
      (r) =>
        r !== run && r.orient === "h" && Math.abs(r.coord - run.coord) < EPS,
    );
    run.extendStart = !neighbours.some((r) => Math.abs(r.to - run.from) < EPS);
    run.extendEnd = !neighbours.some((r) => Math.abs(r.from - run.to) < EPS);
  }

  return runs;
}

/** For each indoor room: which sides have doors/windows, used to place furniture against a free wall. */
export function roomSides(room: Room, runs: WallRun[]): RoomSideInfo[] {
  const sides: Side[] = ["back", "front", "left", "right"];
  return sides.map((side) => {
    const length = side === "back" || side === "front" ? room.w : room.d;
    let solid = 0;
    let doors = 0;
    let windows = 0;
    for (const run of runs) {
      if (!run.rooms.includes(room.id)) continue;
      if (
        side === "back" &&
        !(run.orient === "h" && Math.abs(run.coord - room.z) < EPS)
      )
        continue;
      if (
        side === "front" &&
        !(run.orient === "h" && Math.abs(run.coord - (room.z + room.d)) < EPS)
      )
        continue;
      if (
        side === "left" &&
        !(run.orient === "v" && Math.abs(run.coord - room.x) < EPS)
      )
        continue;
      if (
        side === "right" &&
        !(run.orient === "v" && Math.abs(run.coord - (room.x + room.w)) < EPS)
      )
        continue;
      // Only the part of the run along this room counts.
      const lo = run.orient === "h" ? room.x : room.z;
      const hi = lo + length;
      const from = Math.max(run.from, lo);
      const to = Math.min(run.to, hi);
      if (to - from <= EPS) continue;
      solid += to - from;
      for (const o of run.openings) {
        if (o.center + o.width / 2 < from || o.center - o.width / 2 > to)
          continue;
        if (o.kind === "window") windows++;
        else doors++;
      }
    }
    return { side, length, solid, doors, windows };
  });
}

/** Walls ranked from best to worst for the main furniture (bed headboard, TV, kitchen counter). */
export function rankSides(room: Room, runs: WallRun[]): Side[] {
  const info = roomSides(room, runs);
  const score = (s: RoomSideInfo) =>
    (s.solid / s.length > 0.8 ? 100 : 0) -
    s.doors * 60 -
    s.windows * 15 +
    s.length;
  return info.sort((a, b) => score(b) - score(a)).map((s) => s.side);
}

/** Best wall to put the main furniture against. */
export function anchorSide(room: Room, runs: WallRun[]): Side {
  return rankSides(room, runs)[0];
}

export type RoomDoor = {
  kind: Opening["kind"];
  /** Middle of the walkable part of the opening. */
  x: number;
  z: number;
  /** Unit vector pointing into the room. */
  inX: number;
  inZ: number;
  /** Floor area just inside the door that must stay clear of furniture. */
  clear: { minX: number; maxX: number; minZ: number; maxZ: number };
};

/** Every door (not window) on the edges of `room`, including glass doors onto terraces. */
export function roomDoors(
  room: Room,
  runs: WallRun[],
  depth = 0.9,
): RoomDoor[] {
  const out: RoomDoor[] = [];
  for (const run of runs) {
    if (!run.rooms.includes(room.id) && run.outdoor !== room.id) continue;
    const onEdge =
      run.orient === "h"
        ? Math.abs(run.coord - room.z) < EPS ||
          Math.abs(run.coord - (room.z + room.d)) < EPS
        : Math.abs(run.coord - room.x) < EPS ||
          Math.abs(run.coord - (room.x + room.w)) < EPS;
    if (!onEdge) continue;
    const lo = run.orient === "h" ? room.x : room.z;
    const hi = lo + (run.orient === "h" ? room.w : room.d);
    const side = sideOf(run, room);
    const [inX, inZ] =
      side === "back"
        ? [0, 1]
        : side === "front"
          ? [0, -1]
          : side === "left"
            ? [1, 0]
            : [-1, 0];
    for (const o of run.openings) {
      if (o.kind === "window") continue;
      const a = o.center - o.width / 2;
      const b = o.center + o.width / 2;
      if (b < lo + EPS || a > hi - EPS) continue;
      // A glass door has a fixed panel on its first half; you walk through the second half.
      const walkA = o.kind === "glass-door" ? o.center : a;
      const mid = (Math.max(walkA, lo) + Math.min(b, hi)) / 2;
      const p0 = run.coord;
      const p1 = run.coord + (run.orient === "h" ? inZ : inX) * depth;
      const clear =
        run.orient === "h"
          ? {
              minX: a - 0.1,
              maxX: b + 0.1,
              minZ: Math.min(p0, p1),
              maxZ: Math.max(p0, p1),
            }
          : {
              minX: Math.min(p0, p1),
              maxX: Math.max(p0, p1),
              minZ: a - 0.1,
              maxZ: b + 0.1,
            };
      out.push(
        run.orient === "h"
          ? { kind: o.kind, x: mid, z: run.coord, inX, inZ, clear }
          : { kind: o.kind, x: run.coord, z: mid, inX, inZ, clear },
      );
    }
  }
  return out;
}

/** Bounding box of rooms on a level (or all levels). */
export function planBounds(plan: FloorPlan, level?: number) {
  const rooms =
    level === undefined
      ? plan.rooms
      : plan.rooms.filter((r) => roomLevel(r) === level);
  const minX = Math.min(...rooms.map((r) => r.x));
  const minZ = Math.min(...rooms.map((r) => r.z));
  const maxX = Math.max(...rooms.map((r) => r.x + r.w));
  const maxZ = Math.max(...rooms.map((r) => r.z + r.d));
  return {
    minX,
    minZ,
    maxX,
    maxZ,
    w: maxX - minX,
    d: maxZ - minZ,
    cx: (minX + maxX) / 2,
    cz: (minZ + maxZ) / 2,
  };
}

/** Solid pieces of a run after cutting out openings: [from, to] intervals. */
export function solidPieces(run: WallRun): [number, number][] {
  const cuts = run.openings
    .map(
      (o) =>
        [o.center - o.width / 2, o.center + o.width / 2] as [number, number],
    )
    .sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  let pos = run.from;
  for (const [a, b] of cuts) {
    if (a > pos + EPS) out.push([pos, a]);
    pos = Math.max(pos, b);
  }
  if (run.to > pos + EPS) out.push([pos, run.to]);
  return out;
}
