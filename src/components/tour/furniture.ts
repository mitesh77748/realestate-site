import * as THREE from "three";
import type { RoomType } from "@/lib/types";
import type { Materials } from "./materials";

/**
 * Furniture is built in a room-local frame: the room is W wide (x) and D deep (z),
 * centred on the origin, with the "anchor" wall (headboard, TV, counter) at z = -D/2.
 */

const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 24);
const SPHERE = new THREE.SphereGeometry(0.5, 20, 14);
export const sharedGeometries = [BOX, CYL, SPHERE];

type M = THREE.Material;

class Builder {
  constructor(
    public g: THREE.Group,
    public m: Materials,
  ) {}

  /** Box with its base at height y. Things you could bump into are marked solid for walk-mode collisions. */
  box(mat: M, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) {
    const mesh = new THREE.Mesh(BOX, mat);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y + h / 2, z);
    mesh.rotation.y = ry;
    mesh.castShadow = h > 0.05;
    mesh.receiveShadow = true;
    mesh.userData.solid = h > 0.3 && y < 0.9;
    this.g.add(mesh);
    return mesh;
  }

  cyl(mat: M, r: number, h: number, x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(CYL, mat);
    mesh.scale.set(r * 2, h, r * 2);
    mesh.position.set(x, y + h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.solid = h > 0.3 && y < 0.9 && r > 0.12;
    this.g.add(mesh);
    return mesh;
  }

  sphere(mat: M, r: number, x: number, y: number, z: number, sy = 1) {
    const mesh = new THREE.Mesh(SPHERE, mat);
    mesh.scale.set(r * 2, r * 2 * sy, r * 2);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    this.g.add(mesh);
    return mesh;
  }

  plant(x: number, z: number, scale = 1) {
    this.cyl(this.m.pot, 0.2 * scale, 0.4 * scale, x, 0, z);
    this.sphere(this.m.plant, 0.35 * scale, x, 0.75 * scale, z, 1.3);
    this.sphere(this.m.plantDark, 0.25 * scale, x + 0.12 * scale, 1.05 * scale, z - 0.05, 1.2);
  }

  rug(w: number, d: number, x: number, z: number, mat: M = this.m.rug) {
    this.box(mat, w, 0.012, d, x, 0.003, z);
  }

  sofa(w: number, x: number, z: number, ry = 0, mat: M = this.m.fabric) {
    const grp = new THREE.Group();
    const b = new Builder(grp, this.m);
    b.box(mat, w, 0.42, 0.92, 0, 0, 0);
    b.box(mat, w, 0.45, 0.22, 0, 0.42, 0.35);
    b.box(mat, 0.2, 0.62, 0.92, -w / 2 + 0.1, 0, 0);
    b.box(mat, 0.2, 0.62, 0.92, w / 2 - 0.1, 0, 0);
    const cushions = Math.max(2, Math.round(w / 0.8));
    for (let i = 0; i < cushions; i++) {
      const cw = (w - 0.4) / cushions;
      b.box(this.m.fabricWarm, cw - 0.04, 0.1, 0.7, -w / 2 + 0.2 + cw * (i + 0.5), 0.42, -0.05);
    }
    grp.position.set(x, 0, z);
    grp.rotation.y = ry;
    this.g.add(grp);
  }

  chair(x: number, z: number, ry: number, mat: M = this.m.woodLight) {
    const grp = new THREE.Group();
    const b = new Builder(grp, this.m);
    b.box(mat, 0.46, 0.06, 0.46, 0, 0.42, 0);
    for (const [lx, lz] of [
      [-0.19, -0.19],
      [0.19, -0.19],
      [-0.19, 0.19],
      [0.19, 0.19],
    ])
      b.box(this.m.woodDark, 0.04, 0.42, 0.04, lx, 0, lz);
    b.box(mat, 0.46, 0.45, 0.05, 0, 0.48, 0.2);
    grp.position.set(x, 0, z);
    grp.rotation.y = ry;
    grp.children.forEach((c) => (c.userData.solid = false));
    grp.children[0].userData.solid = true;
    this.g.add(grp);
  }

  table(w: number, d: number, x: number, z: number, h = 0.74, top: M = this.m.wood) {
    this.box(top, w, 0.05, d, x, h - 0.05, z);
    const lx = w / 2 - 0.08;
    const lz = d / 2 - 0.08;
    for (const [a, b] of [
      [-lx, -lz],
      [lx, -lz],
      [-lx, lz],
      [lx, lz],
    ])
      this.box(this.m.woodDark, 0.06, h - 0.05, 0.06, x + a, 0, z + b);
    // one invisible-ish solid block so you can't walk through the table
    const block = this.box(top, w, 0.01, d, x, 0, z);
    block.userData.solid = true;
    block.scale.y = h;
    block.position.y = h / 2;
    block.visible = false;
  }

  pendant(x: number, z: number, y = 2.1) {
    this.box(this.m.black, 0.01, 2.8 - y, 0.01, x, y, z);
    this.sphere(this.m.lamp, 0.16, x, y - 0.05, z);
  }
}

// ---------------- Room sets ----------------

function living(b: Builder, W: number, D: number) {
  const back = -D / 2;
  const tvW = Math.min(2.0, W * 0.45);
  b.box(b.m.woodDark, tvW, 0.45, 0.42, 0, 0, back + 0.31);
  b.box(b.m.screen, Math.min(1.6, tvW * 0.85), 0.85, 0.05, 0, 0.75, back + 0.12);
  const z0 = back + Math.min(D * 0.5, 3.1);
  b.rug(Math.min(W * 0.62, 3.4), Math.min(D * 0.5, 2.6), 0, z0);
  b.table(1.1, 0.6, 0, z0, 0.38, b.m.woodLight);
  const sw = Math.min(2.6, W * 0.52);
  const zs = Math.min(z0 + 1.25, D / 2 - 0.6);
  b.sofa(sw, 0, zs, 0);
  if (W > 4.4) b.sofa(0.95, -(sw / 2 + 0.75), z0, Math.PI / 2, b.m.fabricBlue);
  if (W > 4.4) b.sofa(0.95, sw / 2 + 0.75, z0, -Math.PI / 2, b.m.fabricBlue);
  b.plant(W / 2 - 0.4, back + 0.4);
  b.plant(-W / 2 + 0.4, back + 0.4, 0.8);
  b.cyl(b.m.black, 0.015, 1.5, -sw / 2 - 0.3, 0, zs + 0.2);
  b.sphere(b.m.lamp, 0.15, -sw / 2 - 0.3, 1.55, zs + 0.2);
}

function lounge(b: Builder, W: number, D: number) {
  const sw = Math.min(2.4, W * 0.45);
  b.rug(Math.min(W * 0.55, 3), Math.min(D * 0.55, 2.4), 0, 0, b.m.rugDark);
  b.table(1, 0.55, 0, 0, 0.38, b.m.woodLight);
  b.sofa(sw, 0, Math.min(1.1, D / 2 - 0.6), 0, b.m.fabricGreen);
  b.box(b.m.wood, Math.min(2, W * 0.4), 2.0, 0.35, 0, 0, -D / 2 + 0.25);
  b.plant(W / 2 - 0.4, D / 2 - 0.4);
}

function dining(b: Builder, W: number, D: number) {
  const tw = Math.min(2.2, W * 0.55);
  const td = Math.min(1.0, D * 0.35);
  b.rug(tw + 1.4, td + 1.6, 0, 0);
  b.table(tw, td, 0, 0, 0.75, b.m.wood);
  const per = Math.max(1, Math.floor(tw / 0.65));
  for (let i = 0; i < per; i++) {
    const x = -tw / 2 + (tw / per) * (i + 0.5);
    b.chair(x, -td / 2 - 0.3, Math.PI);
    b.chair(x, td / 2 + 0.3, 0);
  }
  if (W > tw + 1.6) {
    b.chair(-tw / 2 - 0.35, 0, -Math.PI / 2);
    b.chair(tw / 2 + 0.35, 0, Math.PI / 2);
  }
  b.pendant(-tw / 4, 0);
  b.pendant(tw / 4, 0);
}

function kitchen(b: Builder, W: number, D: number) {
  const back = -D / 2;
  const run = W - 0.2;
  const fridge = run > 3 ? 0.9 : 0;
  const counter = run - fridge;
  const cx = -W / 2 + 0.1 + counter / 2;
  b.box(b.m.white, counter, 0.86, 0.6, cx, 0, back + 0.4);
  b.box(b.m.stone, counter + 0.02, 0.04, 0.64, cx, 0.86, back + 0.4);
  b.box(b.m.white, counter, 0.72, 0.35, cx, 1.5, back + 0.28);
  b.box(b.m.black, 0.6, 0.02, 0.5, cx + counter * 0.2, 0.9, back + 0.4);
  b.box(b.m.metal, 0.55, 0.02, 0.4, cx - counter * 0.25, 0.9, back + 0.4);
  if (fridge) b.box(b.m.metal, 0.85, 2.0, 0.7, W / 2 - 0.1 - 0.45, 0, back + 0.45);
  if (D >= 3.8 && W >= 3.2) {
    const iw = Math.min(2.4, W * 0.45);
    const iz = back + 0.7 + 1.3 + 0.5;
    b.box(b.m.woodDark, iw, 0.88, 0.95, 0, 0, iz);
    b.box(b.m.marble, iw + 0.1, 0.05, 1.05, 0, 0.88, iz);
    const stools = Math.max(2, Math.floor(iw / 0.6));
    for (let i = 0; i < stools; i++) {
      const x = -iw / 2 + (iw / stools) * (i + 0.5);
      b.cyl(b.m.black, 0.02, 0.65, x, 0, iz + 0.8);
      b.cyl(b.m.leather, 0.19, 0.06, x, 0.65, iz + 0.8);
    }
    b.pendant(-iw / 4, iz, 2.0);
    b.pendant(iw / 4, iz, 2.0);
  } else {
    b.plant(W / 2 - 0.4, D / 2 - 0.4, 0.7);
  }
}

function bedroom(b: Builder, W: number, D: number) {
  const back = -D / 2;
  const bw = W >= 4.4 ? 1.9 : W >= 3.4 ? 1.6 : 1.4;
  const bl = 2.1;
  const bz = back + 0.12 + bl / 2;
  b.box(b.m.fabricWarm, bw + 0.3, 1.15, 0.1, 0, 0, back + 0.07);
  b.box(b.m.wood, bw + 0.1, 0.3, bl, 0, 0, bz);
  b.box(b.m.bedding, bw, 0.24, bl - 0.08, 0, 0.3, bz);
  b.box(b.m.fabricBlue, bw + 0.04, 0.06, bl * 0.45, 0, 0.5, bz + bl * 0.24);
  b.box(b.m.pillow, bw * 0.42, 0.14, 0.4, -bw * 0.24, 0.54, back + 0.45);
  b.box(b.m.pillow, bw * 0.42, 0.14, 0.4, bw * 0.24, 0.54, back + 0.45);
  if (W >= bw + 1.3) {
    for (const s of [-1, 1]) {
      const x = s * (bw / 2 + 0.38);
      b.box(b.m.woodDark, 0.5, 0.5, 0.42, x, 0, back + 0.33);
      b.cyl(b.m.gold, 0.05, 0.3, x, 0.5, back + 0.33);
      b.sphere(b.m.lamp, 0.12, x, 0.9, back + 0.33);
    }
  }
  if (D >= 3.6) {
    b.rug(bw + 1.0, 1.3, 0, Math.min(bz + bl / 2 + 0.3, D / 2 - 0.8));
    b.box(b.m.fabricWarm, bw * 0.8, 0.45, 0.42, 0, 0, Math.min(bz + bl / 2 + 0.35, D / 2 - 0.4));
  }
  b.plant(W / 2 - 0.35, D / 2 - 0.35, 0.8);
}

function bathroom(b: Builder, W: number, D: number) {
  const back = -D / 2;
  const vw = Math.min(1.4, W * 0.5);
  const vx = -W / 2 + 0.1 + vw / 2;
  b.box(b.m.wood, vw, 0.82, 0.5, vx, 0, back + 0.3);
  b.box(b.m.marble, vw + 0.02, 0.05, 0.52, vx, 0.82, back + 0.3);
  b.cyl(b.m.white, 0.2, 0.08, vx, 0.87, back + 0.3);
  b.box(b.m.glass, vw * 0.9, 0.8, 0.02, vx, 1.2, back + 0.06);
  b.box(b.m.gold, vw * 0.9 + 0.04, 0.02, 0.03, vx, 2.0, back + 0.06);
  // toilet
  const tx = Math.min(W / 2 - 0.35, vx + vw / 2 + 0.55);
  b.box(b.m.white, 0.42, 0.75, 0.18, tx, 0, back + 0.15);
  b.box(b.m.white, 0.38, 0.42, 0.55, tx, 0, back + 0.48);
  if (W * D >= 14) {
    // freestanding tub
    b.box(b.m.white, 1.7, 0.58, 0.8, 0, 0, Math.min(0.8, D / 2 - 0.6));
    b.box(b.m.water, 1.5, 0.02, 0.6, 0, 0.5, Math.min(0.8, D / 2 - 0.6));
    b.plant(W / 2 - 0.35, D / 2 - 0.35, 0.7);
  } else if (D >= 2.4) {
    // walk-in shower in the far corner
    const sx = W / 2 - 0.5;
    const sz = D / 2 - 0.5;
    b.box(b.m.marble, 0.9, 0.04, 0.9, sx, 0, sz);
    const glass = b.box(b.m.glass, 0.02, 2.0, 0.9, sx - 0.45, 0, sz);
    glass.userData.solid = true;
    b.box(b.m.metal, 0.2, 0.02, 0.2, sx + 0.2, 2.05, sz + 0.2);
  }
}

function powder(b: Builder, W: number, D: number) {
  const back = -D / 2;
  b.box(b.m.woodDark, 0.7, 0.82, 0.42, -W / 4, 0, back + 0.25);
  b.cyl(b.m.white, 0.18, 0.08, -W / 4, 0.82, back + 0.25);
  b.box(b.m.glass, 0.6, 0.7, 0.02, -W / 4, 1.2, back + 0.05);
  b.box(b.m.white, 0.4, 0.75, 0.18, W / 4, 0, back + 0.15);
  b.box(b.m.white, 0.36, 0.42, 0.5, W / 4, 0, back + 0.45);
}

function office(b: Builder, W: number, D: number) {
  const back = -D / 2;
  const dw = Math.min(1.6, W * 0.5);
  b.box(b.m.wood, dw, 0.04, 0.75, 0, 0.72, back + 0.5);
  b.box(b.m.woodDark, 0.05, 0.72, 0.7, -dw / 2 + 0.05, 0, back + 0.5);
  b.box(b.m.woodDark, 0.05, 0.72, 0.7, dw / 2 - 0.05, 0, back + 0.5);
  const block = b.box(b.m.wood, dw, 0.72, 0.75, 0, 0, back + 0.5);
  block.visible = false;
  b.box(b.m.screen, 0.62, 0.38, 0.04, 0, 0.92, back + 0.25);
  b.cyl(b.m.black, 0.26, 0.48, 0, 0, back + 1.25);
  b.box(b.m.black, 0.46, 0.5, 0.06, 0, 0.5, back + 1.48);
  b.box(b.m.woodLight, 0.36, 2.0, Math.min(1.8, D * 0.45), -W / 2 + 0.28, 0, back + Math.min(1.8, D * 0.45) / 2 + 0.2);
  b.plant(W / 2 - 0.35, D / 2 - 0.4, 0.8);
}

function hall(b: Builder, W: number, D: number) {
  if (Math.min(W, D) < 2.2) {
    b.rug(Math.max(W, D) > W ? W * 0.5 : W * 0.8, Math.max(W, D) > W ? D * 0.8 : D * 0.5, 0, 0, b.m.rugDark);
    return;
  }
  const back = -D / 2;
  b.box(b.m.woodDark, Math.min(1.4, W * 0.4), 0.8, 0.38, 0, 0, back + 0.25);
  b.box(b.m.gold, 0.8, 0.8, 0.03, 0, 1.25, back + 0.04);
  b.rug(Math.min(2.4, W * 0.55), Math.min(1.8, D * 0.45), 0, 0.2, b.m.rugDark);
  b.plant(W / 2 - 0.4, back + 0.4, 1.1);
  b.sphere(b.m.lamp, 0.3, 0, 2.25, 0, 0.5);
}

function closet(b: Builder, W: number, D: number) {
  const back = -D / 2;
  b.box(b.m.white, W - 0.2, 2.2, 0.55, 0, 0, back + 0.35);
  if (D > 2.4) {
    b.box(b.m.white, 0.55, 2.2, D - 1.2, -W / 2 + 0.35, 0, 0.2);
    b.box(b.m.woodDark, Math.min(1.4, W * 0.35), 0.9, 0.6, 0.2, 0, 0.3);
  }
}

function laundry(b: Builder, W: number, D: number) {
  const back = -D / 2;
  b.box(b.m.white, 0.6, 0.85, 0.6, -W / 2 + 0.45, 0, back + 0.4);
  b.box(b.m.white, 0.6, 0.85, 0.6, -W / 2 + 1.1, 0, back + 0.4);
  b.cyl(b.m.screen, 0.2, 0.02, -W / 2 + 0.45, 0.5, back + 0.71);
  b.box(b.m.woodLight, Math.min(W - 0.2, 2.6), 0.04, 0.62, -W / 2 + 0.1 + Math.min(W - 0.2, 2.6) / 2, 0.88, back + 0.4);
  b.box(b.m.white, Math.min(W - 0.2, 2.6), 0.6, 0.35, -W / 2 + 0.1 + Math.min(W - 0.2, 2.6) / 2, 1.6, back + 0.28);
}

function garage(b: Builder) {
  b.box(b.m.car, 1.85, 0.75, 4.5, 0, 0.2, 0);
  b.box(b.m.car, 1.6, 0.5, 2.4, 0, 0.95, -0.2);
  b.box(b.m.glass, 1.62, 0.45, 2.3, 0, 0.97, -0.2);
}

function terrace(b: Builder, W: number, D: number) {
  const n = Math.min(3, Math.floor(W / 1.6));
  for (let i = 0; i < n; i++) {
    const x = -W / 2 + 0.9 + i * 1.2;
    b.box(b.m.white, 0.7, 0.3, 1.9, x, 0, 0.2);
    const back = b.box(b.m.white, 0.7, 0.05, 0.7, x, 0.45, -0.6);
    back.rotation.x = -0.6;
  }
  if (W > 5) {
    b.table(1.6, 0.9, W / 2 - 1.8, 0, 0.74, b.m.woodLight);
    b.chair(W / 2 - 2.3, -0.75, Math.PI, b.m.white);
    b.chair(W / 2 - 1.3, -0.75, Math.PI, b.m.white);
    b.chair(W / 2 - 2.3, 0.75, 0, b.m.white);
    b.chair(W / 2 - 1.3, 0.75, 0, b.m.white);
  }
  b.plant(-W / 2 + 0.4, D / 2 - 0.4, 1.2);
  b.plant(W / 2 - 0.4, -D / 2 + 0.4, 1.2);
}

function balcony(b: Builder, W: number) {
  b.chair(-0.5, 0, Math.PI / 2, b.m.white);
  b.cyl(b.m.metal, 0.3, 0.6, 0.2, 0, 0);
  b.chair(0.9, 0, -Math.PI / 2, b.m.white);
  if (W > 3) b.plant(W / 2 - 0.4, 0, 0.9);
}

function pool(b: Builder, W: number, D: number) {
  const pw = Math.max(1, W - 1.6);
  const pd = Math.max(1, D - 1.6);
  const water = b.box(b.m.water, pw, 0.02, pd, 0, 0.02, 0);
  water.castShadow = false;
  const block = b.box(b.m.water, pw, 0.5, pd, 0, 0, 0);
  block.visible = false;
}

function workspace(b: Builder, W: number, D: number) {
  const podW = 2.9;
  const podD = 3.0;
  const cols = Math.max(1, Math.floor((W - 1.6) / (podW + 1.2)));
  const rows = Math.max(1, Math.floor((D - 1.6) / (podD + 0.6)));
  const startX = -((cols - 1) * (podW + 1.2)) / 2;
  const startZ = -((rows - 1) * (podD + 0.6)) / 2;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const x = startX + i * (podW + 1.2);
      const z = startZ + j * (podD + 0.6);
      b.box(b.m.white, podW, 0.04, 1.5, x, 0.72, z);
      const block = b.box(b.m.white, podW, 0.72, 1.5, x, 0, z);
      block.visible = false;
      b.box(b.m.fabricGreen, podW, 0.4, 0.04, x, 0.76, z);
      for (const s of [-1, 1])
        for (const k of [-0.7, 0.7]) {
          b.box(b.m.screen, 0.55, 0.33, 0.03, x + k, 0.9, z + s * 0.35);
          b.cyl(b.m.black, 0.25, 0.48, x + k, 0, z + s * 1.15);
        }
    }
  b.plant(W / 2 - 0.5, -D / 2 + 0.5, 1.2);
  b.plant(-W / 2 + 0.5, D / 2 - 0.5, 1.2);
  b.plant(W / 2 - 0.5, D / 2 - 0.5, 1.2);
}

function meeting(b: Builder, W: number, D: number) {
  const back = -D / 2;
  const tw = Math.min(4, W * 0.6);
  const td = Math.min(1.4, D * 0.35);
  b.table(tw, td, 0, 0.2, 0.75, b.m.woodDark);
  const per = Math.max(2, Math.floor(tw / 0.75));
  for (let i = 0; i < per; i++) {
    const x = -tw / 2 + (tw / per) * (i + 0.5);
    b.cyl(b.m.black, 0.25, 0.48, x, 0, 0.2 - td / 2 - 0.4);
    b.cyl(b.m.black, 0.25, 0.48, x, 0, 0.2 + td / 2 + 0.4);
  }
  b.box(b.m.screen, Math.min(2.2, W * 0.4), 1.2, 0.05, 0, 0.9, back + 0.06);
}

function reception(b: Builder, W: number, D: number) {
  const back = -D / 2;
  b.box(b.m.gold, Math.min(2.4, W * 0.5), 0.9, 0.04, 0, 1.3, back + 0.04);
  b.box(b.m.white, Math.min(2.6, W * 0.55), 1.05, 0.7, 0, 0, back + 1.4);
  b.box(b.m.woodDark, Math.min(2.7, W * 0.56), 0.05, 0.8, 0, 1.05, back + 1.4);
  b.sofa(2, -W / 2 + 1.6, D / 2 - 0.8, 0, b.m.fabricBlue);
  b.plant(W / 2 - 0.5, D / 2 - 0.5, 1.2);
}

function shop(b: Builder, W: number, D: number) {
  // Racks along both side walls
  for (const s of [-1, 1]) {
    const n = Math.floor((D - 2) / 2.2);
    for (let i = 0; i < n; i++) {
      const z = -D / 2 + 1.5 + i * 2.2;
      b.box(b.m.woodLight, 0.45, 1.9, 1.9, s * (W / 2 - 0.35), 0, z);
    }
  }
  // Display tables down the middle
  const tables = Math.max(1, Math.floor((D - 4) / 3));
  for (let i = 0; i < tables; i++) {
    const z = -D / 2 + 2.5 + i * 3;
    b.table(1.6, 1, 0, z, 0.8, b.m.white);
    b.box(b.m.fabricWarm, 0.5, 0.12, 0.4, -0.3, 0.8, z);
    b.box(b.m.fabricBlue, 0.4, 0.15, 0.35, 0.35, 0.8, z + 0.1);
  }
  b.plant(-W / 2 + 1.2, D / 2 - 0.8, 1.3);
  b.plant(W / 2 - 1.2, D / 2 - 0.8, 1.3);
}

function storage(b: Builder, W: number, D: number) {
  const rows = Math.max(1, Math.floor((D - 0.8) / 2.4));
  for (let j = 0; j < rows; j++) {
    const z = -D / 2 + 0.6 + j * 2.4;
    const len = W - 1.6;
    b.box(b.m.metal, len, 2.0, 0.6, -0.4, 0, z);
    for (let k = 0; k < Math.floor(len / 0.8); k++) b.box(b.m.cardboard, 0.6, 0.4, 0.5, -0.4 - len / 2 + 0.4 + k * 0.8, 1.0, z);
  }
}

function warehouse(b: Builder, W: number, D: number) {
  const rackLen = Math.min(W - 6, 20);
  const rows = Math.floor((D - 4) / 3.6);
  for (let j = 0; j < rows; j++) {
    const z = -D / 2 + 2.5 + j * 3.6;
    const grp = new THREE.Group();
    const r = new Builder(grp, b.m);
    const bays = Math.floor(rackLen / 2.7);
    for (let i = 0; i <= bays; i++) r.box(b.m.rackBlue, 0.1, 5.5, 1.1, -rackLen / 2 + i * 2.7, 0, 0);
    for (const y of [0.15, 1.9, 3.6]) {
      r.box(b.m.rackOrange, rackLen, 0.1, 1.1, 0, y, 0);
      for (let i = 0; i < bays; i++) {
        const x = -rackLen / 2 + 1.35 + i * 2.7;
        r.box(b.m.woodLight, 1.1, 0.14, 1.0, x - 0.6, y + 0.1, 0);
        r.box(b.m.cardboard, 1.0, 0.9, 0.9, x - 0.6, y + 0.24, 0);
        r.box(b.m.woodLight, 1.1, 0.14, 1.0, x + 0.6, y + 0.1, 0);
        r.box(b.m.cardboard, 1.0, 1.1, 0.9, x + 0.6, y + 0.24, 0);
      }
    }
    grp.position.set(-1, 0, z);
    b.g.add(grp);
  }
}

/** Build the furniture for one room in its local frame. */
export function furnishRoom(type: RoomType, W: number, D: number, m: Materials) {
  const g = new THREE.Group();
  const b = new Builder(g, m);
  switch (type) {
    case "living":
      living(b, W, D);
      break;
    case "lounge":
      lounge(b, W, D);
      break;
    case "dining":
      dining(b, W, D);
      break;
    case "kitchen":
      kitchen(b, W, D);
      break;
    case "bedroom":
      bedroom(b, W, D);
      break;
    case "bathroom":
      bathroom(b, W, D);
      break;
    case "powder":
      powder(b, W, D);
      break;
    case "office":
      office(b, W, D);
      break;
    case "hall":
      hall(b, W, D);
      break;
    case "closet":
      closet(b, W, D);
      break;
    case "laundry":
      laundry(b, W, D);
      break;
    case "garage":
      garage(b);
      break;
    case "terrace":
      terrace(b, W, D);
      break;
    case "balcony":
      balcony(b, W);
      break;
    case "pool":
      pool(b, W, D);
      break;
    case "workspace":
      workspace(b, W, D);
      break;
    case "meeting":
      meeting(b, W, D);
      break;
    case "reception":
      reception(b, W, D);
      break;
    case "shop":
      shop(b, W, D);
      break;
    case "storage":
      storage(b, W, D);
      break;
    case "warehouse":
      warehouse(b, W, D);
      break;
  }
  return g;
}

/** Simple tree for gardens and land plots. */
export function tree(m: Materials, x: number, z: number, s = 1) {
  const g = new THREE.Group();
  const b = new Builder(g, m);
  b.cyl(m.trunk, 0.12 * s, 1.6 * s, 0, 0, 0);
  b.sphere(m.plant, 1.1 * s, 0, 2.3 * s, 0, 1.1);
  b.sphere(m.plantDark, 0.8 * s, 0.4 * s, 2.9 * s, 0.2 * s, 1);
  g.position.set(x, 0, z);
  return g;
}
