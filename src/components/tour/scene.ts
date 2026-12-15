import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import {
  DOOR_HEIGHT,
  LEVEL_HEIGHT,
  WALL_HEIGHT,
  WALL_THICKNESS,
  computeWalls,
  isOutdoor,
  planBounds,
  rankSides,
  roomSides,
  roomDoors,
  roomLevel,
  solidPieces,
  type RoomDoor,
  type Side,
  type WallRun,
} from "@/lib/plan-geometry";
import type { FloorPlan, LandPlot, Room, RoomType } from "@/lib/types";
import { floorTile, type FloorKind, type Materials } from "./materials";
import { furnishRoom, tree, type FurnishOpts } from "./furniture";
import { buildSurroundings } from "./surroundings";
import type { FurnishLevel, TourStyle } from "@/lib/tour-style";

export type Segment = { x1: number; z1: number; x2: number; z2: number };
export type Rect = { minX: number; maxX: number; minZ: number; maxZ: number };

export type TourRoom = {
  id: string;
  name: string;
  level: number;
  cx: number;
  cz: number;
  w: number;
  d: number;
  type: RoomType;
  /** Where "jump to room" puts you: just inside the main door, facing in. [x, z, yaw] */
  entry?: [number, number, number];
  /** Doorways (and open-plan gaps) to other rooms on the same floor: where they are and where they lead. */
  links: { x: number; z: number; to: string }[];
};

/** Camera yaw that looks along (dx, dz). Yaw 0 looks toward -z. */
const yawFor = (dx: number, dz: number) => Math.atan2(-dx, -dz);

/** Spot `inside` metres into the room from a door, facing into the room. */
const entryFor = (door: RoomDoor, inside = 0.8): [number, number, number] => [
  door.x + door.inX * inside,
  door.z + door.inZ * inside,
  yawFor(door.inX, door.inZ),
];

const overlapArea = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX)) * Math.max(0, Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ));

function solidBoxes(group: THREE.Group): Rect[] {
  group.updateMatrixWorld(true);
  const out: Rect[] = [];
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.userData.solid) return;
    const bb = new THREE.Box3().setFromObject(o);
    out.push({ minX: bb.min.x, maxX: bb.max.x, minZ: bb.min.z, maxZ: bb.max.z });
  });
  return out;
}

export type TourScene = {
  root: THREE.Group;
  levelGroups: THREE.Group[];
  ceilingGroups: THREE.Group[];
  labels: { obj: CSS2DObject; level: number }[];
  floors: THREE.Mesh[];
  colliders: { walls: Segment[]; boxes: Rect[] }[];
  rooms: TourRoom[];
  levelNames: string[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number; cx: number; cz: number; size: number };
  /** Where walk mode starts: [x, z, yaw]. */
  start: [number, number, number];
  /** Re-furnishes every room (as listed, empty or fully furnished). */
  refurnish?: (level: FurnishLevel) => void;
  /** The neighbourhood outside the windows, when the home has one. */
  outside?: THREE.Group;
};

const floorKind: Partial<Record<RoomType, FloorKind>> = {
  kitchen: "tile",
  laundry: "tile",
  powder: "marble",
  bathroom: "marble",
  garage: "concrete",
  storage: "concrete",
  warehouse: "concrete",
  workspace: "carpet",
  shop: "concrete",
  terrace: "deck",
  balcony: "deck",
  pool: "stone",
};

const BOX = new THREE.BoxGeometry(1, 1, 1);

function addBox(group: THREE.Group, mat: THREE.Material, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number) {
  const mesh = new THREE.Mesh(BOX, mat);
  mesh.position.set(cx, cy, cz);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function floorPlane(mat: THREE.Material, kind: FloorKind, w: number, d: number) {
  const geo = new THREE.PlaneGeometry(w, d);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / floorTile[kind], (uv.getY(i) * d) / floorTile[kind]);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

function label(text: string, sub: string) {
  const div = document.createElement("div");
  div.className = "tour-label";
  div.textContent = text;
  if (sub) {
    const span = document.createElement("span");
    span.textContent = sub;
    div.appendChild(span);
  }
  return new CSS2DObject(div);
}

/** Place the pieces of one wall run (solid parts, lintels, sills, glass). */
function buildRun(run: WallRun, y0: number, group: THREE.Group, m: Materials, walls: Segment[]) {
  const T = WALL_THICKNESS;
  const H = run.orient === "v" ? WALL_HEIGHT - 0.004 : WALL_HEIGHT;
  const mat = run.exterior ? m.wallOutside : m.wall;
  const at = (a: number, b: number, yA: number, yB: number, thick = T, useMat: THREE.Material = mat) => {
    const c = (a + b) / 2;
    const len = b - a;
    if (len <= 0.001 || yB - yA <= 0.001) return;
    if (run.orient === "h") addBox(group, useMat, c, y0 + (yA + yB) / 2, run.coord, len, yB - yA, thick);
    else addBox(group, useMat, run.coord, y0 + (yA + yB) / 2, c, thick, yB - yA, len);
  };
  const seg = (a: number, b: number) =>
    walls.push(run.orient === "h" ? { x1: a, z1: run.coord, x2: b, z2: run.coord } : { x1: run.coord, z1: a, x2: run.coord, z2: b });

  const start = run.from - (run.extendStart ? T / 2 : 0);
  const end = run.to + (run.extendEnd ? T / 2 : 0);

  for (const [a, b] of solidPieces(run)) {
    const aa = Math.abs(a - run.from) < 1e-6 ? start : a;
    const bb = Math.abs(b - run.to) < 1e-6 ? end : b;
    at(aa, bb, 0, H);
    seg(aa, bb);
  }

  for (const o of run.openings) {
    const a = o.center - o.width / 2;
    const b = o.center + o.width / 2;
    if (o.kind === "window") {
      const sill = o.sill ?? 0.9;
      const top = sill < 0.5 ? 2.5 : 2.2;
      at(a, b, 0, sill);
      at(a, b, top, H);
      at(a, b, sill, top, 0.03, m.glass);
      at(a, a + 0.05, sill, top, 0.06, m.frame);
      at(b - 0.05, b, sill, top, 0.06, m.frame);
      seg(a, b);
    } else {
      const lintel = o.kind === "glass-door" ? 2.45 : DOOR_HEIGHT;
      at(a, b, lintel, H);
      at(a, a + 0.05, 0, lintel, T + 0.02, m.frame);
      at(b - 0.05, b, 0, lintel, T + 0.02, m.frame);
      if (o.kind === "glass-door") {
        // one fixed glass panel beside the open slider
        at(a + 0.05, (a + b) / 2, 0, lintel, 0.03, m.glass);
        seg(a, (a + b) / 2);
      }
    }
  }
}

/** Furniture placed against the chosen wall (optionally mirrored left-to-right). */
function placeFurniture(room: Room, side: Side, y0: number, m: Materials, opts: FurnishOpts, mirror = false) {
  const rotated = side === "left" || side === "right";
  const W = rotated ? room.d : room.w;
  const D = rotated ? room.w : room.d;
  const g = furnishRoom(room.type, W, D, m, opts);
  g.position.set(room.x + room.w / 2, y0, room.z + room.d / 2);
  g.rotation.y = side === "back" ? 0 : side === "front" ? Math.PI : side === "left" ? Math.PI / 2 : -Math.PI / 2;
  if (mirror) g.scale.x = -1;
  return g;
}

/**
 * Tries each wall (and its mirror image) for the room's furniture and keeps the first
 * layout that leaves every doorway clear, so every room can be walked into.
 */
const opposite: Record<Side, Side> = { back: "front", front: "back", left: "right", right: "left" };

function furnishClear(room: Room, ranked: Side[], doors: RoomDoor[], y0: number, m: Materials, opts: FurnishOpts, windowSides = new Set<Side>()) {
  let best: { g: THREE.Group; boxes: Rect[]; overlap: number } | null = null;
  // Never put the TV, bed head or counter against a wall with a door (or a glass door to the balcony)
  // when another wall is free.
  const sideOfDoor = (d: RoomDoor): Side => (d.inZ > 0 ? "back" : d.inZ < 0 ? "front" : d.inX > 0 ? "left" : "right");
  const withDoor = new Set(doors.map(sideOfDoor));
  const free = ranked.filter((s) => !withDoor.has(s));
  const tries: [Side, FurnishOpts][] = [
    ...free.map((s): [Side, FurnishOpts] => [s, opts]),
    ...free.map((s): [Side, FurnishOpts] => [s, { ...opts, compact: true }]),
    ...ranked.filter((s) => withDoor.has(s)).map((s): [Side, FurnishOpts] => [s, opts]),
  ];
  for (const [side, o] of tries) {
    for (const mirror of [false, true]) {
      const g = placeFurniture(room, side, y0, m, { ...o, footWindow: windowSides.has(opposite[side]) }, mirror);
      const boxes = solidBoxes(g);
      const overlap = boxes.reduce((sum, b) => sum + doors.reduce((s, d) => s + overlapArea(b, d.clear), 0), 0);
      if (!best || overlap < best.overlap - 1e-6) best = { g, boxes, overlap };
      if (overlap === 0) return best;
    }
  }
  return best!;
}

/** Where you can walk from a room: through each door, and across open-plan edges. */
function roomLinks(plan: FloorPlan, room: Room, doors: RoomDoor[]) {
  const level = roomLevel(room);
  const out: TourRoom["links"] = [];
  const add = (x: number, z: number, to: string) => {
    if (to !== room.id && !out.some((l) => l.to === to)) out.push({ x, z, to });
  };
  for (const d of doors) {
    const px = d.x - d.inX * 0.3;
    const pz = d.z - d.inZ * 0.3;
    const other = plan.rooms.find(
      (o) => o.id !== room.id && roomLevel(o) === level && px > o.x && px < o.x + o.w && pz > o.z && pz < o.z + o.d,
    );
    if (other) add(d.x, d.z, other.id);
  }
  for (const [a, b] of plan.open ?? []) {
    const id = a === room.id ? b : b === room.id ? a : null;
    const o = id && plan.rooms.find((r) => r.id === id);
    if (!o) continue;
    const near = (p: number, q: number) => Math.abs(p - q) < 0.02;
    const midZ = (Math.max(room.z, o.z) + Math.min(room.z + room.d, o.z + o.d)) / 2;
    const midX = (Math.max(room.x, o.x) + Math.min(room.x + room.w, o.x + o.w)) / 2;
    if (near(room.x + room.w, o.x)) add(o.x, midZ, o.id);
    else if (near(o.x + o.w, room.x)) add(room.x, midZ, o.id);
    else if (near(room.z + room.d, o.z)) add(midX, o.z, o.id);
    else if (near(o.z + o.d, room.z)) add(midX, room.z, o.id);
  }
  return out;
}

function railings(room: Room, plan: FloorPlan, y0: number, group: THREE.Group, m: Materials, walls: Segment[]) {
  const level = roomLevel(room);
  const indoor = plan.rooms.filter((r) => roomLevel(r) === level && !isOutdoor(r));
  const touches = (orient: "h" | "v", coord: number, a: number, b: number) =>
    indoor.some((r) =>
      orient === "h"
        ? (Math.abs(r.z - coord) < 0.01 || Math.abs(r.z + r.d - coord) < 0.01) && r.x < b - 0.01 && r.x + r.w > a + 0.01
        : (Math.abs(r.x - coord) < 0.01 || Math.abs(r.x + r.w - coord) < 0.01) && r.z < b - 0.01 && r.z + r.d > a + 0.01,
    );
  const edges: ["h" | "v", number, number, number][] = [
    ["h", room.z, room.x, room.x + room.w],
    ["h", room.z + room.d, room.x, room.x + room.w],
    ["v", room.x, room.z, room.z + room.d],
    ["v", room.x + room.w, room.z, room.z + room.d],
  ];
  for (const [o, c, a, b] of edges) {
    if (touches(o, c, a, b)) continue;
    const mid = (a + b) / 2;
    const len = b - a;
    if (o === "h") {
      addBox(group, m.glass, mid, y0 + 0.55, c, len, 1.05, 0.03);
      addBox(group, m.metal, mid, y0 + 1.08, c, len, 0.04, 0.06);
      walls.push({ x1: a, z1: c, x2: b, z2: c });
    } else {
      addBox(group, m.glass, c, y0 + 0.55, mid, 0.03, 1.05, len);
      addBox(group, m.metal, c, y0 + 1.08, mid, 0.06, 0.04, len);
      walls.push({ x1: c, z1: a, x2: c, z2: b });
    }
  }
}

export function buildPlanScene(plan: FloorPlan, m: Materials, style?: TourStyle): TourScene {
  const root = new THREE.Group();
  const indoorFloor: FloorKind = style?.floor ?? "wood";
  let opts: FurnishOpts = { level: style?.furnishing ?? "full", ac: style?.ac ?? "none", fans: style?.fans ?? false };
  const furnished: { room: Room; ranked: Side[]; doors: RoomDoor[]; windows: Set<Side>; y0: number; level: number; g: THREE.Group; boxes: Rect[] }[] = [];
  const all = planBounds(plan);
  const sill = plan.setting === "apartment" ? 0.35 : plan.setting === "commercial" ? 0.6 : 0.9;
  const levelGroups: THREE.Group[] = [];
  const ceilingGroups: THREE.Group[] = [];
  const labels: TourScene["labels"] = [];
  const floors: THREE.Mesh[] = [];
  const colliders: TourScene["colliders"] = [];
  const rooms: TourRoom[] = [];

  plan.levels.forEach((_, level) => {
    const y0 = level * LEVEL_HEIGHT;
    const group = new THREE.Group();
    const ceilings = new THREE.Group();
    const walls: Segment[] = [];
    const boxes: Rect[] = [];
    const runs = computeWalls(plan, level, sill);
    runs.forEach((run) => buildRun(run, y0, group, m, walls));

    for (const room of plan.rooms.filter((r) => roomLevel(r) === level)) {
      const outdoor = isOutdoor(room);
      const kind = floorKind[room.type] ?? indoorFloor;
      const cx = room.x + room.w / 2;
      const cz = room.z + room.d / 2;

      const floor = floorPlane(m.floors[kind], kind, room.w, room.d);
      floor.position.set(cx, y0 + (outdoor ? 0.03 : 0.004), cz);
      floor.userData = { room: room.id, level };
      group.add(floor);
      floors.push(floor);

      // Slab under upper floors (and under apartments) – it is also the ceiling of the floor below.
      if (level > 0 || plan.setting === "apartment") {
        addBox(group, m.slab, cx, y0 - 0.15, cz, room.w, 0.3, room.d);
      }
      if (!outdoor) {
        const ceil = new THREE.Mesh(new THREE.PlaneGeometry(room.w, room.d), m.ceiling);
        ceil.rotation.x = Math.PI / 2;
        ceil.position.set(cx, y0 + WALL_HEIGHT - 0.002, cz);
        ceilings.add(ceil);
      }
      if (outdoor && (level > 0 || plan.setting === "apartment")) railings(room, plan, y0, group, m, walls);

      const doors = roomDoors(room, runs);
      const ranked: Side[] = outdoor ? ["back", "front", "left", "right"] : rankSides(room, runs);
      const windows = new Set(roomSides(room, runs).filter((s) => s.windows > 0).map((s) => s.side));
      const furniture = furnishClear(room, ranked, doors, y0, m, opts, windows);
      group.add(furniture.g);
      boxes.push(...furniture.boxes);
      furnished.push({ room, ranked, doors, windows, y0, level, g: furniture.g, boxes: furniture.boxes });
      // Enter through an inside door if there is one, else through a glass door or the front door.
      const rank = (d: RoomDoor) => (d.kind === "door" ? 0 : d.kind === "entrance" ? 1 : 2);
      const main = [...doors].sort((a, b) => rank(a) - rank(b))[0];

      const sqft = Math.round(room.w * room.d * 10.764);
      const tag = label(room.name, `${sqft.toLocaleString("en-IN")} sq ft`);
      tag.position.set(cx, y0 + 0.3, cz);
      group.add(tag);
      labels.push({ obj: tag, level });
      rooms.push({
        id: room.id,
        name: room.name,
        level,
        cx,
        cz,
        w: room.w,
        d: room.d,
        type: room.type,
        entry: main ? entryFor(main, Math.min(0.8, Math.min(room.w, room.d) / 2 - 0.1)) : undefined,
        links: roomLinks(plan, room, doors),
      });
    }

    root.add(group);
    root.add(ceilings);
    levelGroups.push(group);
    ceilingGroups.push(ceilings);
    colliders.push({ walls, boxes });
  });

  // Surroundings
  const pad = 14;
  if (plan.setting === "garden") {
    const grass = floorPlane(m.floors.grass, "grass", all.w + pad * 2, all.d + pad * 2);
    grass.position.set(all.cx, -0.02, all.cz);
    root.add(grass);
    const path = floorPlane(m.floors.stone, "stone", 1.6, pad);
    const entrance = plan.rooms.find((r) => r.id === plan.entrance);
    if (entrance && (plan.entranceSide ?? "front") === "front") {
      path.position.set(entrance.x + entrance.w / 2, -0.01, all.maxZ + pad / 2);
      root.add(path);
    }
    const spots: [number, number, number][] = [
      [all.minX - 4, all.minZ - 3, 1.1],
      [all.maxX + 4, all.minZ - 2, 1],
      [all.minX - 5, all.maxZ + 4, 0.9],
      [all.maxX + 5, all.maxZ + 5, 1.2],
      [all.cx + all.w * 0.3, all.minZ - 8, 1],
      [all.minX - 7, all.cz, 1.3],
      [all.maxX + 7, all.cz + 2, 1],
    ];
    spots.forEach(([x, z, s]) => root.add(tree(m, x, z, s)));
  } else if (plan.setting === "commercial") {
    const ground = floorPlane(m.floors.asphalt, "asphalt", all.w + pad * 2, all.d + pad * 2);
    ground.position.set(all.cx, -0.02, all.cz);
    root.add(ground);
    const pavement = floorPlane(m.floors.concrete, "concrete", all.w + 8, all.d + 8);
    pavement.position.set(all.cx, -0.01, all.cz);
    root.add(pavement);
  }

  // Apartments: the tower below and the neighbourhood (sea, lake, golf, hills or city) outside.
  let outside: THREE.Group | undefined;
  if (style && plan.setting === "apartment") {
    outside = buildSurroundings(style, { ...all, size: Math.max(all.w, all.d) }, m);
    root.add(outside);
  }

  const refurnish = (level: FurnishLevel) => {
    opts = { ...opts, level };
    for (const f of furnished) {
      levelGroups[f.level].remove(f.g);
      const next = furnishClear(f.room, f.ranked, f.doors, f.y0, m, opts, f.windows);
      levelGroups[f.level].add(next.g);
      f.g = next.g;
      f.boxes = next.boxes;
    }
    colliders.forEach((c, l) => {
      c.boxes.length = 0;
      for (const f of furnished) if (f.level === l) c.boxes.push(...f.boxes);
    });
  };

  // Walk mode starts just inside the front door, facing into the home.
  const entranceRoom = plan.rooms.find((r) => r.id === plan.entrance) ?? plan.rooms[0];
  const frontDoor = roomDoors(entranceRoom, computeWalls(plan, roomLevel(entranceRoom), sill)).find((d) => d.kind === "entrance");
  const entrance = rooms.find((r) => r.id === entranceRoom.id) ?? rooms[0];
  const side = plan.entranceSide ?? "front";
  const yaw = side === "front" ? 0 : side === "back" ? Math.PI : side === "left" ? -Math.PI / 2 : Math.PI / 2;
  const start: TourScene["start"] = frontDoor ? entryFor(frontDoor, 1.0) : [entrance.cx, entrance.cz, yaw];

  return {
    root,
    levelGroups,
    ceilingGroups,
    labels,
    floors,
    colliders,
    rooms,
    levelNames: plan.levels,
    bounds: { ...all, size: Math.max(all.w, all.d) },
    start,
    refurnish,
    outside,
  };
}

/** Land plot: boundary posts, road frontage, buildable area and dimensions. */
export function buildLandScene(land: LandPlot, m: Materials): TourScene {
  const root = new THREE.Group();
  const group = new THREE.Group();
  const { w, d } = land;
  const pad = 30;
  const grass = floorPlane(m.floors.grass, "grass", w + pad * 2, d + pad * 2);
  grass.position.set(w / 2, -0.03, d / 2);
  group.add(grass);

  const plot = floorPlane(m.floors.soil, "soil", w, d);
  plot.position.set(w / 2, 0, d / 2);
  plot.userData = { room: "plot", level: 0 };
  group.add(plot);

  // Road along the front
  const road = floorPlane(m.floors.asphalt, "asphalt", w + pad * 2, 8);
  road.position.set(w / 2, 0.005, d + 6);
  group.add(road);
  for (let x = -pad + 2; x < w + pad; x += 6) addBox(group, m.roadLine, x, 0.012, d + 6, 3, 0.01, 0.15);

  // Boundary posts and rope
  const corners: [number, number][] = [
    [0, 0],
    [w, 0],
    [w, d],
    [0, d],
  ];
  corners.forEach(([x, z]) => addBox(group, m.post, x, 0.6, z, 0.15, 1.2, 0.15));
  addBox(group, m.goldLine, w / 2, 0.9, 0, w, 0.08, 0.08);
  addBox(group, m.goldLine, w / 2, 0.9, d, w, 0.08, 0.08);
  addBox(group, m.goldLine, 0, 0.9, d / 2, 0.08, 0.08, d);
  addBox(group, m.goldLine, w, 0.9, d / 2, 0.08, 0.08, d);
  // boundary band on the ground, easy to see from far away
  addBox(group, m.goldLine, w / 2, 0.02, 0, w, 0.02, 0.4);
  addBox(group, m.goldLine, w / 2, 0.02, d, w, 0.02, 0.4);
  addBox(group, m.goldLine, 0, 0.02, d / 2, 0.4, 0.02, d);
  addBox(group, m.goldLine, w, 0.02, d / 2, 0.4, 0.02, d);

  // Buildable area after setbacks, scaled to the plot (a 40×60 ft site gets ~1 m sides, ~2.7 m front).
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const side = clamp(w * 0.08, 1, 3);
  const front = clamp(d * 0.15, 1.5, 7.5);
  const rear = clamp(d * 0.08, 1, 7.5);
  const bx0 = side;
  const bx1 = w - side;
  const bz0 = rear;
  const bz1 = d - front;
  const line = (x: number, z: number, sx: number, sz: number) => addBox(group, m.roadLine, x, 0.02, z, sx, 0.02, sz);
  for (let x = bx0; x < bx1 - 0.5; x += 3) {
    const len = Math.min(2, bx1 - x);
    line(x + len / 2, bz0, len, 0.3);
    line(x + len / 2, bz1, len, 0.3);
  }
  for (let z = bz0; z < bz1 - 0.5; z += 3) {
    const len = Math.min(2, bz1 - z);
    line(bx0, z + len / 2, 0.3, len);
    line(bx1, z + len / 2, 0.3, len);
  }

  // Trees around the plot
  for (let i = 0; i < 14; i++) {
    const t = i / 14;
    const x = i % 2 === 0 ? -6 - (i % 3) * 3 : w + 6 + (i % 3) * 3;
    group.add(tree(m, x, t * d * 1.1, 0.9 + (i % 3) * 0.2));
  }
  if (w > 25) {
    group.add(tree(m, w * 0.2, d * 0.85, 1.3));
    group.add(tree(m, w * 0.8, d * 0.15, 1.1));
  }

  const labels: TourScene["labels"] = [];
  const addLabel = (text: string, sub: string, x: number, z: number) => {
    const l = label(text, sub);
    l.position.set(x, 0.4, z);
    group.add(l);
    labels.push({ obj: l, level: 0 });
  };
  const sqft = Math.round(w * d * 10.764);
  const ft = (m: number) => Math.round(m * 3.281);
  addLabel("Plot", `${sqft.toLocaleString("en-IN")} sq ft · ${Math.round(sqft / 9).toLocaleString("en-IN")} sq yd`, w / 2, d / 2);
  addLabel(`${ft(w)} ft`, "road frontage", w / 2, d - 1.5);
  addLabel(`${ft(d)} ft`, "depth", w > 25 ? w - 2 : w + 2, d / 2);
  addLabel("Buildable area", "after setbacks", (bx0 + bx1) / 2, (bz0 + bz1) / 2 - Math.min(4, d * 0.2));
  addLabel("Road access", "", w / 2, d + 6);

  root.add(group);
  const size = Math.max(w, d);
  return {
    root,
    levelGroups: [group],
    ceilingGroups: [new THREE.Group()],
    labels,
    floors: [plot],
    colliders: [{ walls: [], boxes: [] }],
    rooms: [],
    levelNames: ["Plot"],
    bounds: { minX: 0, maxX: w, minZ: 0, maxZ: d, cx: w / 2, cz: d / 2, size },
    start: [w / 2, d + 2, 0],
  };
}
