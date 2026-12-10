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
    wood: std("#ffffff", { map: planks("#b48a62", "#7d5b3e", 3), roughness: 0.6 }),
    tile: std("#ffffff", { map: tiles("#e8e4dc", "#cfc8bc", 4, 5), roughness: 0.4 }),
    marble: std("#ffffff", { map: tiles("#f1efeb", "#d9d5ce", 3, 7, true), roughness: 0.25 }),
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
    wall: std("#f5f3ef", { roughness: 0.9 }),
    wallOutside: std("#ebe5da", { roughness: 0.9 }),
    ceiling: std("#fbfaf8", { roughness: 1, side: THREE.DoubleSide }),
    slab: std("#d9d4cb"),
    glass: new THREE.MeshPhysicalMaterial({
      color: "#cfe7f3",
      transparent: true,
      opacity: 0.28,
      roughness: 0.05,
      metalness: 0.1,
      depthWrite: false,
    }),
    frame: std("#2b2d30", { roughness: 0.5 }),
    wood: std("#9b7451"),
    woodLight: std("#c7a47c"),
    woodDark: std("#5b4330"),
    white: std("#f4f2ed"),
    fabric: std("#a3a7ab"),
    fabricWarm: std("#cdbda4"),
    fabricBlue: std("#5f7489"),
    fabricGreen: std("#6f7d64"),
    leather: std("#8a5a3b", { roughness: 0.55 }),
    black: std("#25272a", { roughness: 0.4 }),
    metal: std("#b9bec4", { metalness: 0.75, roughness: 0.3 }),
    gold: std("#b8925a", { metalness: 0.65, roughness: 0.35 }),
    stone: std("#3e4044", { roughness: 0.3 }),
    marble: std("#ebe9e4", { roughness: 0.2 }),
    bedding: std("#fbfaf7"),
    pillow: std("#e7e2d8"),
    rug: std("#dacfbd"),
    rugDark: std("#7d8892"),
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
  };
}

export type Materials = ReturnType<typeof makeMaterials>;
