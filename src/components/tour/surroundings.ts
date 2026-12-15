import * as THREE from "three";
import { LEVEL_HEIGHT } from "@/lib/plan-geometry";
import type { TourStyle } from "@/lib/tour-style";
import { tree } from "./furniture";
import type { Materials } from "./materials";

type Bounds = { minX: number; maxX: number; minZ: number; maxZ: number; cx: number; cz: number; size: number };

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DISC = new THREE.CircleGeometry(1, 48);
const SPHERE = new THREE.SphereGeometry(1, 24, 12);
export const surroundingGeometries = [DISC, SPHERE];

/** Box whose facade texture repeats every 24 m across and 36 m up (6 windows × 12 floors). */
function towerGeometry(w: number, h: number, d: number) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const across = [d, d, w, w, w, w]; // faces: +x, −x, +y, −y, +z, −z
  for (let face = 0; face < 6; face++)
    for (let k = 0; k < 4; k++) {
      const i = face * 4 + k;
      const up = face === 2 || face === 3 ? d : h;
      uv.setXY(i, (uv.getX(i) * across[face]) / 28, (uv.getY(i) * up) / 38);
    }
  return geo;
}

function flat(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, sx: number, sz: number) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.set(sx, sz, 1);
  mesh.position.set(x, y, z);
  mesh.receiveShadow = false;
  return mesh;
}

/**
 * What an apartment looks out on, built around the home at its real height: its own tower
 * below it, the neighbourhood, and the sea, a lake, a golf course or hills on the balcony side
 * (the back of the plan, towards −z) when the listing has that view.
 */
export function buildSurroundings(style: TourStyle, b: Bounds, m: Materials) {
  const g = new THREE.Group();
  const own: THREE.BufferGeometry[] = [];
  g.userData.dispose = () => own.forEach((x) => x.dispose());
  const block = (mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) => {
    const geo = towerGeometry(w, h, d);
    own.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const r = rng(style.seed);
  const ground = -Math.max(1, style.storey) * LEVEL_HEIGHT - 0.3;
  const far = 900;

  // Ground and the tower the home is in.
  const plane = new THREE.PlaneGeometry(1, 1);
  own.push(plane);
  g.add(flat(plane, m.cityGround, b.cx, ground, b.cz, far * 2, far * 2));
  block(m.towers[style.seed % 3], b.maxX - b.minX + 1.2, -ground - 0.3, b.maxZ - b.minZ + 1.2, b.cx, ground / 2 - 0.15, b.cz);

  // Roads in a loose grid.
  for (let i = -3; i <= 3; i++) {
    g.add(flat(plane, m.road, b.cx + i * 90 + 30, ground + 0.15, b.cz, 9, far * 2));
    g.add(flat(plane, m.road, b.cx, ground + 0.15, b.cz + i * 90 + 45, far * 2, 9));
  }

  // The view on the balcony side.
  const edge = b.minZ - 30; // where open ground starts behind the home
  let clear: (x: number, z: number) => boolean = () => true;
  if (style.view === "sea") {
    g.add(flat(plane, m.sea, b.cx, ground + 0.45, edge - 40 - far / 2, far * 2, far));
    g.add(flat(plane, m.sand, b.cx, ground + 0.3, edge - 20, far * 2, 40));
    clear = (_x, z) => z > edge;
  } else if (style.view === "lake") {
    const lz = edge - 120;
    g.add(flat(DISC, m.lawn, b.cx, ground + 0.3, lz, 150, 95));
    g.add(flat(DISC, m.sea, b.cx + 10, ground + 0.45, lz, 125, 70));
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const t = tree(m, b.cx + Math.cos(a) * 140, lz + Math.sin(a) * 85, 2.2 + r() * 1.2);
      t.position.y = ground;
      g.add(t);
    }
    clear = (x, z) => ((x - b.cx) / 165) ** 2 + ((z - lz) / 110) ** 2 > 1;
  } else if (style.view === "golf") {
    const gz = edge - 160;
    g.add(flat(plane, m.lawn, b.cx, ground + 0.3, gz, 420, 300));
    for (let i = 0; i < 4; i++) g.add(flat(DISC, m.fairway, b.cx - 140 + i * 95, ground + 0.45, gz - 40 + (i % 2) * 70, 40, 90));
    for (let i = 0; i < 40; i++) {
      const t = tree(m, b.cx - 200 + r() * 400, gz - 140 + r() * 280, 2 + r() * 1.5);
      t.position.y = ground;
      g.add(t);
    }
    clear = (x, z) => Math.abs(x - b.cx) > 215 || Math.abs(z - gz) > 155;
  } else if (style.view === "hills") {
    for (let i = 0; i < 7; i++) {
      const hill = new THREE.Mesh(SPHERE, m.hill);
      const s = 120 + r() * 120;
      hill.scale.set(s, 40 + r() * 70, s * 0.8);
      hill.position.set(b.cx - 450 + i * 150 + r() * 60, ground, edge - 380 - r() * 120);
      g.add(hill);
    }
  }

  // Neighbouring buildings: kept below the home nearby so they frame the view instead of blocking it.
  const top = -ground;
  let placed = 0;
  for (let tries = 0; tries < 400 && placed < 45; tries++) {
    const a = r() * Math.PI * 2;
    const dist = 60 + r() * 260;
    const x = b.cx + Math.cos(a) * dist;
    const z = b.cz + Math.sin(a) * dist;
    if (!clear(x, z)) continue;
    const w = 14 + r() * 18;
    const d = 14 + r() * 18;
    // well below the home close by, so the dollhouse and the window views stay open
    const cap = dist < 170 ? Math.max(9, top * 0.55) : Math.max(15, top * 0.95);
    const h = Math.max(9, cap * (0.35 + r() * 0.65));
    block(m.towers[Math.floor(r() * 3)], w, h, d, x, ground + h / 2, z);
    placed++;
  }
  return g;
}
