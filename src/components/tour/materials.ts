import * as THREE from "three";

/** Small seeded random generator so textures look the same every time. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number, r: () => number) => void, seed = 1) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  draw(g, size, rng(seed));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function shade(hex: string, amount: number) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, amount);
  return `#${c.getHexString()}`;
}

function planks(base: string, gap: string, seed: number) {
  return canvasTexture(
    512,
    (g, s, r) => {
      g.fillStyle = base;
      g.fillRect(0, 0, s, s);
      const rows = 8;
      const h = s / rows;
      for (let i = 0; i < rows; i++) {
        let x = -r() * s * 0.5;
        while (x < s) {
          const len = s * (0.35 + r() * 0.4);
          g.fillStyle = shade(base, (r() - 0.5) * 0.08);
          g.fillRect(x, i * h, len, h);
          // grain
          g.strokeStyle = shade(base, -0.06);
          g.globalAlpha = 0.25;
          for (let k = 0; k < 4; k++) {
            g.beginPath();
            const y = i * h + r() * h;
            g.moveTo(x, y);
            g.bezierCurveTo(x + len * 0.3, y + (r() - 0.5) * 6, x + len * 0.6, y + (r() - 0.5) * 6, x + len, y);
            g.stroke();
          }
          g.globalAlpha = 1;
          g.fillStyle = gap;
          g.fillRect(x, i * h, 2, h);
          x += len;
        }
        g.fillStyle = gap;
        g.fillRect(0, i * h, s, 2);
      }
    },
    seed,
  );
}

function tiles(base: string, line: string, count: number, seed: number, veins = false) {
  return canvasTexture(
    512,
    (g, s, r) => {
      g.fillStyle = base;
      g.fillRect(0, 0, s, s);
      const step = s / count;
      for (let i = 0; i < count; i++)
        for (let j = 0; j < count; j++) {
          g.fillStyle = shade(base, (r() - 0.5) * 0.03);
          g.fillRect(i * step, j * step, step, step);
        }
      if (veins) {
        g.strokeStyle = "rgba(120,120,125,0.25)";
        g.lineWidth = 1.5;
        for (let k = 0; k < 14; k++) {
          g.beginPath();
          let x = r() * s;
          let y = r() * s;
          g.moveTo(x, y);
          for (let n = 0; n < 6; n++) {
            x += (r() - 0.3) * 90;
            y += (r() - 0.5) * 60;
            g.lineTo(x, y);
          }
          g.stroke();
        }
      }
      g.strokeStyle = line;
      g.lineWidth = 3;
      for (let i = 0; i <= count; i++) {
        g.beginPath();
        g.moveTo(i * step, 0);
        g.lineTo(i * step, s);
        g.moveTo(0, i * step);
        g.lineTo(s, i * step);
        g.stroke();
      }
    },
    seed,
  );
}

function noise(base: string, spread: number, dots: number, seed: number) {
  return canvasTexture(
    256,
    (g, s, r) => {
      g.fillStyle = base;
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < dots; i++) {
        g.fillStyle = shade(base, (r() - 0.5) * spread);
        const size = 1 + r() * 3;
        g.fillRect(r() * s, r() * s, size, size);
      }
    },
    seed,
  );
}

/** Long wood grain for furniture, doors and wardrobes. */
function grain(base: string, seed: number) {
  return canvasTexture(
    512,
    (g, s, r) => {
      g.fillStyle = base;
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 220; i++) {
        g.strokeStyle = shade(base, (r() - 0.55) * 0.12);
        g.globalAlpha = 0.35 + r() * 0.4;
        g.lineWidth = 0.6 + r() * 2.2;
        const y = r() * s;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(s * 0.33, y + (r() - 0.5) * 14, s * 0.66, y + (r() - 0.5) * 14, s, y + (r() - 0.5) * 6);
        g.stroke();
      }
      g.globalAlpha = 1;
    },
    seed,
  );
}

/** Fine woven fabric. */
function weave(base: string, seed: number) {
  return canvasTexture(
    256,
    (g, s, r) => {
      g.fillStyle = base;
      g.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 2)
        for (let x = 0; x < s; x += 2) {
          g.fillStyle = shade(base, ((x + y) % 4 === 0 ? 0.025 : -0.02) + (r() - 0.5) * 0.03);
          g.fillRect(x, y, 2, 2);
        }
    },
    seed,
  );
}

/** Tower facade: concrete floor bands with tinted glass between them, a few lit rooms. */
function facade(wall: string, glass: string, seed: number) {
  return canvasTexture(
    512,
    (g, s, r) => {
      g.fillStyle = wall;
      g.fillRect(0, 0, s, s);
      const rows = 12;
      const cols = 8;
      const fh = s / rows;
      const cw = s / cols;
      for (let j = 0; j < rows; j++) {
        // glass strip for this floor, with mullions
        const y = j * fh + fh * 0.22;
        const h = fh * 0.62;
        for (let i = 0; i < cols; i++) {
          const lit = r() < 0.06;
          g.fillStyle = lit ? "#d9cfae" : shade(glass, (r() - 0.5) * 0.05 + (1 - j / rows) * 0.04);
          g.fillRect(i * cw + 2, y, cw - 4, h);
          // faint sky reflection on the upper part of each pane
          g.fillStyle = "rgba(255,255,255,0.06)";
          g.fillRect(i * cw + 2, y, cw - 4, h * 0.35);
        }
        g.fillStyle = shade(wall, -0.05);
        g.fillRect(0, j * fh + fh * 0.84, s, 2);
      }
    },
    seed,
  );
}

export type FloorKind = "wood" | "tile" | "marble" | "concrete" | "carpet" | "deck" | "stone" | "grass" | "asphalt" | "soil";

/** Size of one texture repeat on the floor, in metres. */
export const floorTile: Record<FloorKind, number> = {
  wood: 2.4,
  tile: 2.4,
  marble: 2.4,
  concrete: 3,
  carpet: 2,
  deck: 2,
  stone: 2.4,
  grass: 4,
  asphalt: 4,
  soil: 5,
};

export function makeMaterials() {
  const std = (color: string, opts: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...opts });

  const floors: Record<FloorKind, THREE.MeshStandardMaterial> = {
    wood: std("#ffffff", { map: planks("#b48a62", "#7d5b3e", 3), roughness: 0.45 }),
    tile: std("#ffffff", { map: tiles("#ece8e1", "#d6cfc4", 3, 5), roughness: 0.22 }),
    marble: std("#ffffff", { map: tiles("#f3f1ec", "#dedad3", 2, 7, true), roughness: 0.12 }),
    concrete: std("#ffffff", { map: noise("#bdb8b0", 0.08, 3000, 9) }),
    carpet: std("#ffffff", { map: noise("#8c929a", 0.06, 6000, 11) }),
    deck: std("#ffffff", { map: planks("#8d6a4b", "#4d3826", 13), roughness: 0.75 }),
    stone: std("#ffffff", { map: tiles("#ddd3c3", "#c4b8a5", 3, 15), roughness: 0.7 }),
    grass: std("#ffffff", { map: noise("#7fa35c", 0.12, 9000, 17), roughness: 1 }),
    asphalt: std("#ffffff", { map: noise("#4a4d52", 0.06, 6000, 19), roughness: 0.95 }),
    soil: std("#ffffff", { map: noise("#a8a074", 0.12, 9000, 21), roughness: 1 }),
  };

  return {
    floors,
    wall: std("#ffffff", { map: noise("#f2efe9", 0.025, 4000, 51), roughness: 0.92 }),
    wallOutside: std("#ffffff", { map: noise("#e6dfd2", 0.04, 4000, 53), roughness: 0.95 }),
    ceiling: std("#fbfaf8", { roughness: 1, side: THREE.DoubleSide }),
    slab: std("#d9d4cb"),
    glass: new THREE.MeshPhysicalMaterial({
      color: "#dcecf4",
      transparent: true,
      opacity: 0.18,
      roughness: 0.02,
      metalness: 0,
      reflectivity: 0.6,
      depthWrite: false,
    }),
    frame: std("#2b2d30", { roughness: 0.5 }),
    wood: std("#ffffff", { map: grain("#94704f", 61), roughness: 0.55 }),
    woodLight: std("#ffffff", { map: grain("#c4a27a", 63), roughness: 0.55 }),
    woodDark: std("#ffffff", { map: grain("#5a4231", 67), roughness: 0.5 }),
    white: std("#f2f0eb", { roughness: 0.35 }),
    fabric: std("#ffffff", { map: weave("#a4a6a6", 71), roughness: 1 }),
    fabricWarm: std("#ffffff", { map: weave("#cdbca2", 73), roughness: 1 }),
    fabricBlue: std("#ffffff", { map: weave("#5c6f82", 79), roughness: 1 }),
    fabricGreen: std("#ffffff", { map: weave("#6c7a62", 83), roughness: 1 }),
    leather: std("#8a5a3b", { roughness: 0.45 }),
    black: std("#232427", { roughness: 0.35 }),
    metal: std("#c4c8cc", { metalness: 1, roughness: 0.22 }),
    gold: std("#c19a5b", { metalness: 1, roughness: 0.28 }),
    stone: std("#ffffff", { map: tiles("#3b3d41", "#3b3d41", 1, 87, true), roughness: 0.15 }),
    marble: std("#ffffff", { map: tiles("#efede8", "#efede8", 1, 89, true), roughness: 0.12 }),
    bedding: std("#ffffff", { map: weave("#fbfaf7", 91), roughness: 1 }),
    pillow: std("#ffffff", { map: weave("#e8e3d9", 93), roughness: 1 }),
    rug: std("#ffffff", { map: noise("#d8ccb8", 0.08, 7000, 97), roughness: 1 }),
    rugDark: std("#ffffff", { map: noise("#76818b", 0.08, 7000, 99), roughness: 1 }),
    plant: std("#4c7a44"),
    plantDark: std("#36593a"),
    pot: std("#d6cdbf"),
    trunk: std("#6b4f37"),
    screen: std("#101214", { roughness: 0.15, metalness: 0.2 }),
    lamp: new THREE.MeshStandardMaterial({ color: "#fff3d9", emissive: "#ffe2a6", emissiveIntensity: 0.9 }),
    water: std("#3aa6d4", { transparent: true, opacity: 0.88, roughness: 0.08, metalness: 0.1 }),
    rackBlue: std("#2f5d8a", { roughness: 0.5 }),
    rackOrange: std("#d9822b", { roughness: 0.5 }),
    cardboard: std("#c49a6c"),
    car: std("#2c3644", { metalness: 0.55, roughness: 0.35 }),
    roadLine: std("#f2efe6"),
    post: std("#f4f2ed"),
    goldLine: new THREE.MeshBasicMaterial({ color: "#b8925a" }),
    // Neighbourhood seen from the windows
    cityGround: std("#9fa596", { roughness: 1 }),
    road: std("#6b6e72", { roughness: 1 }),
    sea: std("#3f7fa3", { roughness: 0.15, metalness: 0.1 }),
    sand: std("#dccfae", { roughness: 1 }),
    lawn: std("#7fa35c", { roughness: 1 }),
    fairway: std("#9cc36b", { roughness: 1 }),
    hill: std("#6f8a55", { roughness: 1 }),
    towers: [
      std("#ffffff", { map: facade("#d9d4cb", "#4f5a62", 31), roughness: 0.7 }),
      std("#ffffff", { map: facade("#c9c7c2", "#45505a", 37), roughness: 0.7 }),
      std("#ffffff", { map: facade("#e2dccf", "#56616a", 41), roughness: 0.7 }),
    ],
  };
}

export type Materials = ReturnType<typeof makeMaterials>;
