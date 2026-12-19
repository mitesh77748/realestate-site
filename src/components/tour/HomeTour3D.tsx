"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Sky } from "three/addons/objects/Sky.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { SSAARenderPass } from "three/addons/postprocessing/SSAARenderPass.js";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  Footprints,
  LayoutGrid,
  List,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  Rotate3d,
  X,
} from "lucide-react";
import type { PanoTour } from "@/lib/panoramas";
import PanoViewer from "./PanoViewer";
import { realRoomTour, type RealRoomInput } from "@/lib/real-rooms";
import type { ListingPano } from "@/lib/listing-types";
import { LEVEL_HEIGHT, WALL_THICKNESS, isOutdoor, roomLevel } from "@/lib/plan-geometry";
import type { FloorPlan, LandPlot } from "@/lib/types";
import { furnishLabels, type FurnishLevel, type TourStyle } from "@/lib/tour-style";
import { sharedGeometries } from "./furniture";
import { surroundingGeometries } from "./surroundings";
import { makeMaterials } from "./materials";
import { buildLandScene, buildPlanScene, type Rect, type Segment, type TourScene } from "./scene";

type Mode = "dollhouse" | "walk" | "plan";

type Api = {
  setMode: (m: Mode) => void;
  setLevel: (l: number) => void;
  goToRoom: (id: string) => void;
  key: (key: string, down: boolean) => void;
  press: (axis: "f" | "s" | "t", value: number) => void;
  reset: () => void;
  setFurnishing: (f: FurnishLevel) => void;
  /** Renders a 360° panorama of every room (Street View style), one at a time. */
  /** The tour object is filled in place, room by room, so it can be shown from the first room. */
  /** Every room with the rooms its doors lead to, for the real-photo 360° tour. */
  roomLinks: () => RealRoomInput[];
  panoramas: (onProgress: (done: number, total: number, tour: PanoTour) => void) => Promise<PanoTour>;
};

const EYE = 1.6;
const BODY = 0.2;
const RADIUS = BODY + WALL_THICKNESS / 2;
const EPS = 1e-3; // tolerance so a visitor resting against a wall counts as settled

function closestOnSegment(x: number, z: number, s: Segment): [number, number] {
  const dx = s.x2 - s.x1;
  const dz = s.z2 - s.z1;
  const len2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - s.x1) * dx + (z - s.z1) * dz) / len2));
  return [s.x1 + t * dx, s.z1 + t * dz];
}

/**
 * Moves the visitor to (x, z) and pushes them out of walls and furniture.
 * Pushing out (instead of refusing the move) lets you slide along walls and
 * eases you through doorways when you walk in slightly off-centre.
 */
function resolve(x: number, z: number, walls: Segment[], boxes: Rect[]): [number, number, boolean] {
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (const s of walls) {
      const [cx, cz] = closestOnSegment(x, z, s);
      const d = Math.hypot(x - cx, z - cz);
      if (d < RADIUS - EPS && d > 1e-6) {
        x = cx + ((x - cx) / d) * RADIUS;
        z = cz + ((z - cz) / d) * RADIUS;
        moved = true;
      }
    }
    for (const b of boxes) {
      const cx = Math.max(b.minX, Math.min(b.maxX, x));
      const cz = Math.max(b.minZ, Math.min(b.maxZ, z));
      const d = Math.hypot(x - cx, z - cz);
      if (d >= BODY - EPS) continue;
      if (d > 1e-6) {
        x = cx + ((x - cx) / d) * BODY;
        z = cz + ((z - cz) / d) * BODY;
      } else {
        // centre is inside the box: leave by the nearest side
        const exits: [number, number, number][] = [
          [x - b.minX, b.minX - BODY, z],
          [b.maxX - x, b.maxX + BODY, z],
          [z - b.minZ, x, b.minZ - BODY],
          [b.maxZ - z, x, b.maxZ + BODY],
        ];
        const [, nx, nz] = exits.sort((a, c) => a[0] - c[0])[0];
        x = nx;
        z = nz;
      }
      moved = true;
    }
    if (!moved) return [x, z, true];
  }
  return [x, z, false];
}

type Area = { minX: number; maxX: number; minZ: number; maxZ: number };

/** Nearest spot to (x, z) where the visitor fits, searched in growing rings (kept inside `area` when given). */
function findFree(x: number, z: number, walls: Segment[], boxes: Rect[], area?: Area): [number, number] {
  const inside = (px: number, pz: number) =>
    !area || (px > area.minX + 0.1 && px < area.maxX - 0.1 && pz > area.minZ + 0.1 && pz < area.maxZ - 0.1);
  const [rx, rz, ok] = resolve(x, z, walls, boxes);
  if (ok && inside(rx, rz)) return [rx, rz];
  for (let r = 0.2; r <= 6; r += 0.2) {
    for (let a = 0; a < 24; a++) {
      const t = (a / 24) * Math.PI * 2;
      const [px, pz, good] = resolve(x + Math.cos(t) * r, z + Math.sin(t) * r, walls, boxes);
      if (good && inside(px, pz)) return [px, pz];
    }
  }
  return [x, z];
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const hints: Record<Mode, string> = {
  dollhouse: "Drag to rotate · Scroll or pinch to zoom · Double-click a room to step inside",
  walk: "Drag to look around · W A S D or arrow keys to walk · or use the buttons",
  plan: "Drag to move · Scroll or pinch to zoom · Double-click a room to step inside",
};

/** Press-and-hold movement button for touch screens. */
function PadButton({
  apiRef,
  axis,
  value,
  label,
  children,
}: {
  apiRef: React.RefObject<Api | null>;
  axis: "f" | "s" | "t";
  value: number;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className="tour-pad"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        apiRef.current?.press(axis, value);
      }}
      onPointerUp={() => {
        apiRef.current?.press(axis, 0);
      }}
      onPointerCancel={() => {
        apiRef.current?.press(axis, 0);
      }}
    >
      {children}
    </button>
  );
}

export default function HomeTour3D({
  plan,
  land,
  title,
  style,
  ownPanos,
}: {
  plan?: FloorPlan;
  land?: LandPlot;
  title: string;
  /** How this home is furnished and what it looks out on. */
  style?: TourStyle;
  /** Real 360° photos of this home's rooms, shown before any similar photo. */
  ownPanos?: ListingPano[];
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<Api | null>(null);
  const [mode, setModeState] = useState<Mode>("dollhouse");
  const [level, setLevelState] = useState(0);
  const [activeRoom, setActiveRoom] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [roomsOpen, setRoomsOpen] = useState<boolean | null>(null);
  const [furnish, setFurnish] = useState<FurnishLevel | undefined>(style?.furnishing);
  // 360° views: made once per furnishing level, kept while the page is open.
  const [street, setStreet] = useState<{ key: string; tour?: PanoTour; done: number; total: number } | null>(null);
  const [streetOpen, setStreetOpen] = useState(false);
  // "real": real 360° photos of similar rooms (instant). "model": this home's own layout, rendered.
  const [streetSource, setStreetSource] = useState<"real" | "model">("real");
  const [real, setReal] = useState<{ key: string; tour: PanoTour } | null>(null);

  const levelNames = useMemo(() => plan?.levels ?? ["Plot"], [plan]);
  const rooms = useMemo(
    () => (plan ? plan.rooms.map((r) => ({ id: r.id, name: r.name, level: roomLevel(r), outdoor: isOutdoor(r) })) : []),
    [plan],
  );

  // ---------- Three.js setup (runs once per home) ----------
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      const id = requestAnimationFrame(() => setError("Your browser could not start 3D graphics (WebGL)."));
      return () => cancelAnimationFrame(id);
    }

    const width = () => Math.max(1, view.clientWidth);
    const height = () => Math.max(1, view.clientHeight);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(width(), height());
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Neutral tone mapping keeps whites white and colours true, like a real-estate photo.
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap; // cheaper than the soft filter, looks almost the same
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";
    view.appendChild(renderer.domElement);

    const labels = new CSS2DRenderer();
    labels.setSize(width(), height());
    Object.assign(labels.domElement.style, { position: "absolute", inset: "0", pointerEvents: "none" });
    view.appendChild(labels.domElement);

    const materials = makeMaterials();
    const tour: TourScene = plan ? buildPlanScene(plan, materials, style) : buildLandScene(land!, materials);
    const { bounds } = tour;
    const size = bounds.size;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#dbe6ee");
    scene.fog = tour.outside
      ? new THREE.Fog("#dbe6ee", 220, 1100)
      : new THREE.Fog("#dbe6ee", size * 3 + 30, size * 8 + 90);
    scene.add(tour.root);

    // Real daylight: an atmospheric sky with the sun in it, and image-based light for soft
    // fill and believable reflections on marble, glass and metal.
    const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(58), THREE.MathUtils.degToRad(35));
    const sky = new Sky();
    sky.scale.setScalar(1800);
    const su = sky.material.uniforms;
    su.turbidity.value = 4;
    su.rayleigh.value = 1.2;
    su.mieCoefficient.value = 0.004;
    su.mieDirectionalG.value = 0.8;
    su.sunPosition.value.copy(sunDir);
    sky.position.set(bounds.cx, 0, bounds.cz);
    scene.add(sky);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.6;

    const hemi = new THREE.HemisphereLight("#eaf2ff", "#b7a68c", 0.7);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight("#fff1dc", 2.6);
    const sunDist = size + 30;
    sun.position.set(bounds.cx + sunDir.x * sunDist, sunDir.y * sunDist, bounds.cz + sunDir.z * sunDist);
    sun.target.position.set(bounds.cx, 0, bounds.cz);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const half = size * 0.8 + 6;
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: size * 4 + 60 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    scene.add(sun, sun.target);

    const camera = new THREE.PerspectiveCamera(50, width() / height(), 0.05, 2000);
    camera.position.set(bounds.cx + size * 1.4 + 10, size * 1.5 + 14, bounds.cz + size * 2 + 14);
    // Ambient occlusion: soft contact shadows in corners and under furniture (skipped on small screens).
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    // Only indoors at eye level: from far above, the sea and the ground band with AO.
    const ao = window.innerWidth >= 640 ? new GTAOPass(scene, camera, width(), height()) : null;
    if (ao) {
      ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1, scale: 1.1 });
      ao.enabled = false;
      composer.addPass(ao);
    }
    composer.addPass(new OutputPass());
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minDistance = 2.5;
    controls.maxDistance = size * 3.5 + 20;
    controls.target.set(bounds.cx, 0, bounds.cz);
    controls.screenSpacePanning = true;

    // ---------- State kept outside React for the render loop ----------
    let mode: Mode = "dollhouse";
    let level = 0;
    const walk = { x: tour.start[0], z: tour.start[1], yaw: tour.start[2], pitch: -0.08 };
    const keys = new Set<string>();
    const pad = { f: 0, s: 0, t: 0 };
    let tween: { p0: THREE.Vector3; t0: THREE.Vector3; p1: THREE.Vector3; t1: THREE.Vector3; start: number; dur: number } | null = null;
    let lastRoom: string | null = null;

    const levelY = (l: number) => l * LEVEL_HEIGHT;
    /** Teleport, then step out of any furniture or wall at that spot. */
    const place = (x: number, z: number) => {
      const { walls, boxes } = tour.colliders[level] ?? { walls: [], boxes: [] };
      const room = tour.rooms.find((r) => r.level === level && Math.abs(x - r.cx) <= r.w / 2 && Math.abs(z - r.cz) <= r.d / 2);
      const area = room && { minX: room.cx - room.w / 2, maxX: room.cx + room.w / 2, minZ: room.cz - room.d / 2, maxZ: room.cz + room.d / 2 };
      [walk.x, walk.z] = findFree(x, z, walls, boxes, area);
    };
    place(tour.start[0], tour.start[1]);
    /** Step into a room through its main door, looking in. */
    const enter = (r: TourScene["rooms"][number]) => {
      if (r.entry) {
        place(r.entry[0], r.entry[1]);
        walk.yaw = r.entry[2];
        walk.pitch = -0.08;
      } else place(r.cx, r.cz);
    };
    const levelBounds = (l: number) => {
      const own = tour.rooms.filter((r) => r.level === l);
      if (!own.length) return bounds;
      const minX = Math.min(...own.map((r) => r.cx - r.w / 2));
      const maxX = Math.max(...own.map((r) => r.cx + r.w / 2));
      const minZ = Math.min(...own.map((r) => r.cz - r.d / 2));
      const maxZ = Math.max(...own.map((r) => r.cz + r.d / 2));
      return { minX, maxX, minZ, maxZ, cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2, size: Math.max(maxX - minX, maxZ - minZ) };
    };

    const applyVisibility = () => {
      tour.levelGroups.forEach((g, i) => (g.visible = mode === "dollhouse" ? i <= level : i === level));
      tour.ceilingGroups.forEach((g, i) => (g.visible = mode === "walk" && i === level));
      tour.labels.forEach((l) => (l.obj.visible = mode !== "walk" && l.level === level));
      if (tour.outside) tour.outside.visible = mode !== "plan";
      hemi.intensity = mode === "walk" ? 1.0 : 0.7;
      sun.intensity = mode === "walk" ? 2.2 : 2.6;
      scene.environmentIntensity = mode === "walk" ? 0.85 : 0.6;
      if (ao) ao.enabled = mode === "walk";
      // a closer near plane only at eye level keeps depth precise for the far-away view
      camera.near = mode === "walk" ? 0.05 : 0.5;
      camera.updateProjectionMatrix();
    };

    const tweenTo = (p1: THREE.Vector3, t1: THREE.Vector3, dur = 900) => {
      tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1, t1, start: performance.now(), dur };
    };

    const dollhouseView = () => {
      const b = levelBounds(level);
      const y = levelY(level);
      const r = b.size;
      tweenTo(new THREE.Vector3(b.cx + r * 0.55, y + r * 0.9 + 4, b.cz + r * 1.0 + 3), new THREE.Vector3(b.cx, y, b.cz));
    };

    const planView = () => {
      const b = levelBounds(level);
      const fov = THREE.MathUtils.degToRad(camera.fov);
      const fit = Math.max(b.maxZ - b.minZ, (b.maxX - b.minX) / camera.aspect);
      const dist = (fit / 2 / Math.tan(fov / 2)) * 1.2 + 2;
      const y = levelY(level);
      tweenTo(new THREE.Vector3(b.cx, y + dist, b.cz + 0.01), new THREE.Vector3(b.cx, y, b.cz));
    };

    const setMode = (next: Mode) => {
      mode = next;
      tween = null;
      controls.enabled = next !== "walk";
      controls.enableRotate = next === "dollhouse";
      controls.mouseButtons.LEFT = next === "plan" ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
      controls.touches.ONE = next === "plan" ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
      if (next === "dollhouse") dollhouseView();
      if (next === "plan") planView();
      if (next === "walk") camera.rotation.order = "YXZ";
      applyVisibility();
      setModeState(next);
    };

    const goToRoom = (id: string) => {
      const r = tour.rooms.find((x) => x.id === id);
      if (!r) return;
      level = r.level;
      setLevelState(level);
      setActiveRoom(r.id);
      lastRoom = r.id;
      if (mode === "walk") {
        enter(r);
      } else {
        const y = levelY(level);
        const reach = Math.max(r.w, r.d) * 1.1 + 3;
        if (mode === "plan") tweenTo(new THREE.Vector3(r.cx, y + reach * 1.6, r.cz + 0.01), new THREE.Vector3(r.cx, y, r.cz));
        else tweenTo(new THREE.Vector3(r.cx + reach * 0.5, y + reach * 0.9, r.cz + reach * 0.8), new THREE.Vector3(r.cx, y, r.cz));
      }
      applyVisibility();
    };

    const setLevel = (l: number) => {
      level = l;
      setLevelState(l);
      if (mode === "walk") {
        const own = tour.rooms.filter((r) => r.level === l);
        const pick = own.find((r) => r.type === "hall" || r.type === "lounge") ?? own[0];
        if (pick) enter(pick);
      } else if (mode === "plan") planView();
      else dollhouseView();
      applyVisibility();
    };

    // ---------- 360° views (Street View style) ----------
    // From a free spot near the middle of each room, at eye level, the scene is rendered in six
    // 90° directions (supersampled, with ambient occlusion and the room light on) and stitched
    // into one equirectangular panorama. Door markers lead to the rooms next door.
    let capturing = false;
    const FACE = 1024;
    const PANO_W = 3072;
    const PANO_H = 1536;
    const faces = [
      { f: new THREE.Vector3(1, 0, 0), u: new THREE.Vector3(0, 1, 0) },
      { f: new THREE.Vector3(-1, 0, 0), u: new THREE.Vector3(0, 1, 0) },
      { f: new THREE.Vector3(0, 0, 1), u: new THREE.Vector3(0, 1, 0) },
      { f: new THREE.Vector3(0, 0, -1), u: new THREE.Vector3(0, 1, 0) },
      { f: new THREE.Vector3(0, 1, 0), u: new THREE.Vector3(0, 0, 1) },
      { f: new THREE.Vector3(0, -1, 0), u: new THREE.Vector3(0, 0, -1) },
    ].map((x) => ({ ...x, r: new THREE.Vector3().crossVectors(x.f, x.u) }));
    /** Direction on the panorama → (u, v), the way PanoViewer maps its sphere. */
    const uvOf = (dx: number, dy: number, dz: number) => {
      const len = Math.hypot(dx, dy, dz) || 1;
      let u = Math.atan2(dz, dx) / (Math.PI * 2);
      if (u < 0) u += 1;
      return { u, v: Math.acos(dy / len) / Math.PI };
    };
    // Which cube-face pixel feeds each panorama pixel never changes, so it is worked out once
    // (the slow trigonometry) and every room afterwards only copies pixels.
    let srcFace: Uint8Array | null = null;
    let srcPix: Uint32Array | null = null;
    const buildMap = () => {
      const fa = new Uint8Array(PANO_W * PANO_H);
      const sp = new Uint32Array(PANO_W * PANO_H);
      for (let y = 0; y < PANO_H; y++) {
        const th = ((y + 0.5) / PANO_H) * Math.PI;
        const st = Math.sin(th);
        const dy = Math.cos(th);
        for (let x = 0; x < PANO_W; x++) {
          const ph = ((x + 0.5) / PANO_W) * Math.PI * 2;
          const dx = Math.cos(ph) * st;
          const dz = Math.sin(ph) * st;
          const ax = Math.abs(dx);
          const ay = Math.abs(dy);
          const az = Math.abs(dz);
          const i = ax >= ay && ax >= az ? (dx > 0 ? 0 : 1) : az >= ay ? (dz > 0 ? 2 : 3) : dy > 0 ? 4 : 5;
          const F = faces[i];
          const depth = dx * F.f.x + dy * F.f.y + dz * F.f.z;
          const px = (dx * F.r.x + dy * F.r.y + dz * F.r.z) / depth;
          const py = (dx * F.u.x + dy * F.u.y + dz * F.u.z) / depth;
          const cx = Math.min(FACE - 1, Math.max(0, Math.floor(((px + 1) / 2) * FACE)));
          const cy = Math.min(FACE - 1, Math.max(0, Math.floor(((1 - py) / 2) * FACE)));
          fa[y * PANO_W + x] = i;
          sp[y * PANO_W + x] = (cy * FACE + cx) * 4;
        }
      }
      srcFace = fa;
      srcPix = sp;
    };
    const stitch = (pix: Uint8ClampedArray[], out: ImageData) => {
      if (!srcFace || !srcPix) buildMap();
      const fa = srcFace!;
      const sp = srcPix!;
      const o = new Uint32Array(out.data.buffer);
      const faces32 = pix.map((p) => new Uint32Array(p.buffer, p.byteOffset, p.byteLength >> 2));
      for (let k = 0; k < fa.length; k++) o[k] = faces32[fa[k]][sp[k] >> 2] | 0xff000000;
    };
    const toUrl = (c: HTMLCanvasElement, q: number) =>
      new Promise<string>((res) => c.toBlob((b) => res(b ? URL.createObjectURL(b) : c.toDataURL("image/jpeg", q)), "image/jpeg", q));

    const panoramas: Api["panoramas"] = async (onProgress) => {
      // living room first, then outward room by room (so the doors you see first lead somewhere)
      const big = tour.rooms.filter((r) => r.w * r.d >= 1.5);
      const first = big.find((r) => r.type === "living") ?? big.find((r) => r.type === "hall") ?? big[0];
      const list: typeof big = [];
      const queue = first ? [first] : [];
      while (queue.length) {
        const r = queue.shift()!;
        if (list.includes(r)) continue;
        list.push(r);
        for (const l of r.links) {
          const next = big.find((x) => x.id === l.to);
          if (next && !list.includes(next)) queue.push(next);
        }
        if (!queue.length) {
          const left = big.find((x) => !list.includes(x));
          if (left) queue.push(left);
        }
      }
      const cam = new THREE.PerspectiveCamera(90, 1, 0.05, 2000);
      const pc = new EffectComposer(renderer);
      const ssaa = new SSAARenderPass(scene, cam);
      ssaa.sampleLevel = 1;
      pc.addPass(ssaa);
      const gtao = new GTAOPass(scene, cam, FACE, FACE);
      gtao.updateGtaoMaterial({ radius: 0.7, distanceExponent: 1.5, thickness: 1, scale: 1.2 });
      pc.addPass(gtao);
      pc.addPass(new OutputPass());
      const fill = new THREE.PointLight("#fff4e2", 7, 0, 2);
      scene.add(fill);
      const faceCanvas = document.createElement("canvas");
      faceCanvas.width = faceCanvas.height = FACE;
      const fctx = faceCanvas.getContext("2d", { willReadFrequently: true })!;
      const panoCanvas = document.createElement("canvas");
      panoCanvas.width = PANO_W;
      panoCanvas.height = PANO_H;
      const pctx = panoCanvas.getContext("2d")!;
      const out = pctx.createImageData(PANO_W, PANO_H);
      const prevCanvas = document.createElement("canvas");
      prevCanvas.width = 480;
      prevCanvas.height = 240;
      const prevCtx = prevCanvas.getContext("2d")!;
      const saved = { ratio: renderer.getPixelRatio(), exposure: renderer.toneMappingExposure };
      const result: PanoTour = { rooms: [], sample: false };
      // every door marker, shown once the room it leads to is ready
      const allLinks = new Map<string, PanoTour["rooms"][number]["hotspots"]>();
      const relink = () => {
        const ready = new Set(result.rooms.map((x) => x.id));
        for (const p of result.rooms) p.hotspots = (allLinks.get(p.id) ?? []).filter((h) => ready.has(h.to));
      };
      capturing = true;
      try {
        renderer.setPixelRatio(1);
        renderer.setSize(FACE, FACE, false);
        pc.setSize(FACE, FACE);
        renderer.toneMappingExposure = 1.05;
        hemi.intensity = 1.0;
        sun.intensity = 2.3;
        scene.environmentIntensity = 0.9;
        if (tour.outside) tour.outside.visible = true;
        tour.labels.forEach((l) => (l.obj.visible = false));
        for (let n = 0; n < list.length; n++) {
          const r = list[n];
          tour.levelGroups.forEach((g, l) => (g.visible = l === r.level));
          tour.ceilingGroups.forEach((g, l) => (g.visible = l === r.level));
          const { walls, boxes } = tour.colliders[r.level] ?? { walls: [], boxes: [] };
          const area = { minX: r.cx - r.w / 2, maxX: r.cx + r.w / 2, minZ: r.cz - r.d / 2, maxZ: r.cz + r.d / 2 };
          const [px, pz] = findFree(r.cx, r.cz, walls, boxes, area);
          const eye = levelY(r.level) + 1.5;
          const outdoor = rooms.find((x) => x.id === r.id)?.outdoor;
          fill.visible = !outdoor;
          fill.position.set(r.cx, levelY(r.level) + 2.55, r.cz);
          const pix: Uint8ClampedArray[] = [];
          for (const F of faces) {
            cam.position.set(px, eye, pz);
            cam.up.copy(F.u);
            cam.lookAt(px + F.f.x, eye + F.f.y, pz + F.f.z);
            pc.render();
            fctx.drawImage(renderer.domElement, 0, 0, FACE, FACE);
            pix.push(fctx.getImageData(0, 0, FACE, FACE).data);
          }
          stitch(pix, out);
          pctx.putImageData(out, 0, 0);
          prevCtx.drawImage(panoCanvas, 0, 0, 480, 240);
          // start facing the furniture (the room's main view); in an empty room, the far wall
          let fx = 0;
          let fz = 0;
          for (const b of boxes) {
            if (b.maxX < area.minX || b.minX > area.maxX || b.maxZ < area.minZ || b.minZ > area.maxZ) continue;
            const a = (b.maxX - b.minX) * (b.maxZ - b.minZ);
            fx += ((b.minX + b.maxX) / 2 - px) * a;
            fz += ((b.minZ + b.maxZ) / 2 - pz) * a;
          }
          if (Math.hypot(fx, fz) < 0.05) {
            const far = [
              [area.maxX - px, 1, 0],
              [px - area.minX, -1, 0],
              [area.maxZ - pz, 0, 1],
              [pz - area.minZ, 0, -1],
            ].sort((a, b) => b[0] - a[0])[0];
            [fx, fz] = [far[1], far[2]];
          }
          const start = uvOf(fx, 0, fz).u;
          allLinks.set(
            r.id,
            r.links.map((l) => ({ to: l.to, ...uvOf(l.x - px, levelY(r.level) + 1.0 - eye, l.z - pz) })),
          );
          result.rooms.push({
            id: r.id,
            name: r.name,
            src: await toUrl(panoCanvas, 0.9),
            preview: await toUrl(prevCanvas, 0.8),
            start,
            hotspots: [],
          });
          relink();
          onProgress(n + 1, list.length, result);
          await new Promise((res) => setTimeout(res, 0));
        }
      } finally {
        scene.remove(fill);
        fill.dispose();
        pc.dispose();
        gtao.dispose();
        ssaa.dispose();
        renderer.setPixelRatio(saved.ratio);
        renderer.toneMappingExposure = saved.exposure;
        renderer.setSize(width(), height());
        composer.setSize(width(), height());
        capturing = false;
        applyVisibility();
      }
      // Stairs: the hall of each floor leads to the hall of the floor above or below.
      const halls = result.rooms
        .map((p) => ({ p, r: tour.rooms.find((x) => x.id === p.id)! }))
        .filter(({ r }) => r.type === "hall");
      for (const a of halls)
        for (const b of halls)
          if (Math.abs(a.r.level - b.r.level) === 1)
            allLinks.get(a.p.id)?.push({ to: b.p.id, u: (a.p.start + 0.5) % 1, v: b.r.level > a.r.level ? 0.3 : 0.7 });
      relink();
      return result;
    };

        const reset = () => {
      level = 0;
      place(tour.start[0], tour.start[1]);
      walk.yaw = tour.start[2];
      walk.pitch = -0.08;
      setLevelState(0);
      setMode(mode);
    };

    apiRef.current = {
      setMode,
      setLevel,
      goToRoom,
      press: (axis, value) => {
        pad[axis] = value;
      },
      reset,
      panoramas,
      roomLinks: () =>
        tour.rooms.map((r) => ({ id: r.id, name: r.name, type: r.type, level: r.level, links: r.links.map((l) => l.to) })),
      setFurnishing: (f) => {
        tour.refurnish?.(f);
        if (mode === "walk") place(walk.x, walk.z); // step out of any new furniture
      },
      key: (k, down) => {
        if (down) keys.add(k);
        else keys.delete(k);
      },
    };

    applyVisibility();
    dollhouseView();
    if (process.env.NODE_ENV === "development") {
      // Debug handle for testing the tour from the browser console (dev only).
      Object.assign(window, { __tour: { walk, tour, camera, getLevel: () => level, resolve, findFree } });
    }

    // ---------- Pointer input ----------
    const canvas = renderer.domElement;
    let drag: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => {
      wrapRef.current?.focus({ preventScroll: true });
      if (mode !== "walk") return;
      drag = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || mode !== "walk") return;
      walk.yaw += (e.clientX - drag.x) * 0.004;
      walk.pitch = Math.max(-1.1, Math.min(1.1, walk.pitch + (e.clientY - drag.y) * 0.004));
      drag = { x: e.clientX, y: e.clientY };
    };
    const onUp = () => (drag = null);
    const raycaster = new THREE.Raycaster();
    const onDouble = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const floors = tour.floors.filter((f) => f.userData.level === level);
      const hit = raycaster.intersectObjects(floors, false)[0];
      if (!hit) return;
      place(hit.point.x, hit.point.z);
      if (mode !== "walk") {
        // face the centre of the home
        walk.yaw = Math.atan2(-(bounds.cx - walk.x), -(bounds.cz - walk.z));
        walk.pitch = -0.08;
        setMode("walk");
      }
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("dblclick", onDouble);

    // ---------- Resize ----------
    const ro = new ResizeObserver(() => {
      renderer.setSize(width(), height());
      composer.setSize(width(), height());
      labels.setSize(width(), height());
      camera.aspect = width() / height();
      camera.updateProjectionMatrix();
    });
    ro.observe(view);

    // Draw nothing while the 3D view is scrolled out of sight or the tab is in the background,
    // so the rest of the page scrolls smoothly.
    let onScreen = true;
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
    });
    io.observe(view);

    // ---------- Render loop ----------
    const clock = new THREE.Clock();
    let first = true;
    let roomCheck = 0;
    // Adaptive quality: on a slow graphics chip the picture gets a little less sharp (and finally
    // loses the sun shadow) until it keeps up, instead of stuttering.
    let ratio = renderer.getPixelRatio();
    let slowTime = 0;
    let slowFrames = 0;
    renderer.setAnimationLoop(() => {
      const raw = clock.getDelta();
      const dt = Math.min(raw, 0.1);
      if (capturing || !onScreen || document.hidden) {
        slowTime = 0;
        slowFrames = 0;
        return;
      }
      if (raw < 0.2) {
        slowTime += raw;
        slowFrames++;
      }
      if (slowTime > 1.5) {
        const avg = slowTime / slowFrames;
        slowTime = 0;
        slowFrames = 0;
        if (avg > 0.026) {
          if (ratio > 0.8) {
            ratio = Math.max(0.75, ratio - 0.25);
            renderer.setPixelRatio(ratio);
            composer.setPixelRatio(ratio);
            composer.setSize(width(), height());
          } else if (sun.castShadow) {
            sun.castShadow = false;
          }
        }
      }

      if (mode === "walk") {
        const k = (...names: string[]) => (names.some((n) => keys.has(n)) ? 1 : 0);
        const forward = k("w", "arrowup") - k("s", "arrowdown") + pad.f;
        const strafe = k("d") - k("a") + pad.s;
        const turn = k("arrowleft", "q") - k("arrowright", "e") + pad.t;
        walk.yaw += turn * 1.9 * dt;
        const speed = (keys.has("shift") ? 4.2 : 2.3) * dt;
        const dx = (-Math.sin(walk.yaw) * forward + Math.cos(walk.yaw) * strafe) * speed;
        const dz = (-Math.cos(walk.yaw) * forward - Math.sin(walk.yaw) * strafe) * speed;
        if (dx || dz) {
          const { walls, boxes } = tour.colliders[level] ?? { walls: [], boxes: [] };
          // small sub-steps so fast moves can't tunnel through a thin wall
          const steps = Math.ceil(Math.hypot(dx, dz) / 0.08);
          for (let i = 0; i < steps; i++) {
            const [nx, nz, settled] = resolve(walk.x + dx / steps, walk.z + dz / steps, walls, boxes);
            if (!settled) break; // squeezed between obstacles: stay put
            walk.x = nx;
            walk.z = nz;
          }
          const margin = plan ? 8 : 25;
          walk.x = Math.max(bounds.minX - margin, Math.min(bounds.maxX + margin, walk.x));
          walk.z = Math.max(bounds.minZ - margin, Math.min(bounds.maxZ + margin, walk.z));
        }
        camera.position.set(walk.x, levelY(level) + EYE, walk.z);
        camera.rotation.set(walk.pitch, walk.yaw, 0, "YXZ");

        roomCheck += dt;
        if (roomCheck > 0.25) {
          roomCheck = 0;
          const inside = tour.rooms.find(
            (r) => r.level === level && Math.abs(walk.x - r.cx) <= r.w / 2 && Math.abs(walk.z - r.cz) <= r.d / 2,
          );
          const id = inside?.id ?? null;
          if (id !== lastRoom) {
            lastRoom = id;
            setActiveRoom(id);
          }
        }
      } else {
        if (tween) {
          const t = Math.min(1, (performance.now() - tween.start) / tween.dur);
          const e = ease(t);
          camera.position.lerpVectors(tween.p0, tween.p1, e);
          controls.target.lerpVectors(tween.t0, tween.t1, e);
          if (t >= 1) tween = null;
        }
        controls.update();
      }

      composer.render();
      labels.render(scene, camera);
      if (first) {
        first = false;
        setReady(true);
      }
    });

    // ---------- Cleanup ----------
    return () => {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      io.disconnect();
      controls.dispose();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("dblclick", onDouble);
      tour.outside?.userData.dispose?.();
      composer.dispose();
      envTex.dispose();
      pmrem.dispose();
      sky.geometry.dispose();
      sky.material.dispose();
      const keep = new Set<THREE.BufferGeometry>([...sharedGeometries, ...surroundingGeometries]);
      const geos = new Set<THREE.BufferGeometry>();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh && o.geometry.type === "PlaneGeometry") geos.add(o.geometry);
      });
      geos.forEach((g) => !keep.has(g) && g.dispose());
      [...Object.values(materials), ...materials.towers].forEach((mat) => {
        if (!(mat instanceof THREE.Material)) return;
        if (mat instanceof THREE.MeshStandardMaterial) mat.map?.dispose();
        mat.dispose();
      });
      Object.values(materials.floors).forEach((mat) => {
        mat.map?.dispose();
        mat.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
      view.replaceChildren();
      apiRef.current = null;
    };
    // The scene is built once per home; furnishing changes go through api.setFurnishing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, land]);

  // ---------- Fullscreen (CSS based, works on phones too) ----------
  useEffect(() => {
    if (!fullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFullscreen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [fullscreen]);

  const api = () => apiRef.current;
  const streetKey = furnish ?? "as-built";
  const openReal = () => {
    setStreetSource("real");
    setStreetOpen(true);
    if (real?.key === streetKey) return;
    const links = api()?.roomLinks();
    if (!links || !plan) return;
    const villa = plan.levels.length > 1 || (style?.storey ?? 0) === 0;
    const tourData = realRoomTour(
      links,
      {
        furnish: furnish ?? "semi",
        view: style?.view ?? "city",
        storey: style?.storey ?? 0,
        villa,
        seed: style?.seed ?? 7,
      },
      ownPanos,
    );
    setReal({ key: streetKey, tour: tourData });
  };
  const streetBusy = useRef(false);
  const openStreet = async () => {
    setStreetSource("model");
    setStreetOpen(true);
    if (streetBusy.current) return;
    if (street && street.key === streetKey && (street.tour || street.total)) return;
    const key = streetKey;
    streetBusy.current = true;
    setStreet({ key, done: 0, total: 0 });
    // The living room (or the entrance) first, so the view opens where a visit would start.
    let tourData: PanoTour | undefined;
    try {
      tourData = await api()?.panoramas((done, total, t) => setStreet({ key, tour: t, done, total }));
    } finally {
      streetBusy.current = false;
    }
    if (tourData) setStreet({ key, tour: tourData, done: tourData.rooms.length, total: tourData.rooms.length });
  };
  // Free the old panoramas when new ones replace them or the tour closes.
  // The cleanup waits a moment and is cancelled if the same pictures are still in use, so a hot
  // reload or a re-run of this effect never frees pictures that are on screen.
  const freeTimer = useRef<{ t: PanoTour | undefined; id: number } | null>(null);
  useEffect(() => {
    const t = street?.tour;
    if (freeTimer.current && freeTimer.current.t === t) {
      window.clearTimeout(freeTimer.current.id);
      freeTimer.current = null;
    }
    return () => {
      if (!t) return;
      const id = window.setTimeout(() => {
        t.rooms.forEach((r) => [r.src, r.preview].forEach((u) => u.startsWith("blob:") && URL.revokeObjectURL(u)));
        if (freeTimer.current?.id === id) freeTimer.current = null;
      }, 1500);
      freeTimer.current = { t, id };
    };
  }, [street?.tour]);
    const levelRooms = rooms.filter((r) => r.level === level);
  const modeButtons: { id: Mode; label: string; icon: React.ElementType }[] = [
    { id: "dollhouse", label: "Dollhouse", icon: Box },
    { id: "walk", label: "Walk-through", icon: Footprints },
    { id: "plan", label: "Floor plan", icon: LayoutGrid },
  ];

  return (
    <div
      ref={wrapRef}
      tabIndex={0}
      aria-label={`3D tour of ${title}`}
      onKeyDown={(e) => {
        const k = e.key.toLowerCase();
        if (mode === "walk" && ["w", "a", "s", "d", "q", "e", "shift", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
          e.preventDefault();
          api()?.key(k, true);
        }
      }}
      onKeyUp={(e) => api()?.key(e.key.toLowerCase(), false)}
      onBlur={() => ["w", "a", "s", "d", "q", "e", "shift", "arrowup", "arrowdown", "arrowleft", "arrowright"].forEach((k) => api()?.key(k, false))}
      className={`overflow-hidden bg-[#e7ecf0] outline-none select-none ${
        fullscreen ? "fixed inset-0 z-[70]" : "relative h-full w-full rounded-2xl"
      }`}
    >
      <div ref={viewRef} className="absolute inset-0" />

      {!ready && !error && (
        <div className="absolute inset-0 grid place-items-center bg-[#e7ecf0]">
          <div className="flex flex-col items-center gap-3 text-sm font-medium text-ink/70">
            <span className="size-10 animate-spin rounded-full border-4 border-gold/30 border-t-gold" />
            Building your 3D home…
          </div>
        </div>
      )}
      {error && <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-ink/70">{error}</div>}

      {/* Top bar */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-ink/85 px-3 py-1.5 text-xs font-semibold text-white">{title}</span>
          {furnish && style && furnish !== style.furnishing && (
            <span className="rounded-full bg-gold px-3 py-1.5 text-xs font-semibold text-white">
              Preview: {furnishLabels[furnish].toLowerCase()} · offered {furnishLabels[style.furnishing].toLowerCase()}
            </span>
          )}
          {levelNames.length > 1 &&
            levelNames.map((name, i) => (
              <button
                key={name}
                type="button"
                onClick={() => api()?.setLevel(i)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold shadow-card ${level === i ? "bg-gold text-white" : "bg-white/95 text-ink"}`}
              >
                {name}
              </button>
            ))}
        </div>
        <div className="pointer-events-auto flex gap-1.5">
          {furnish && style && (
            <div
              className="flex items-center rounded-full bg-white/95 p-0.5 text-[11px] font-semibold shadow-card"
              role="group"
              aria-label="Furniture"
            >
              {(["unfurnished", "semi", "full"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    setFurnish(f);
                    api()?.setFurnishing(f);
                  }}
                  aria-pressed={furnish === f}
                  title={f === style.furnishing ? "How this home is offered" : "Preview only"}
                  className={`rounded-full px-2.5 py-1.5 transition-colors ${furnish === f ? "bg-ink text-white" : "text-ink/75 hover:text-ink"}`}
                >
                  {f === "unfurnished" ? "Empty" : f === "semi" ? "Semi" : "Furnished"}
                  {f === style.furnishing && style.listed ? " ✓" : ""}
                </button>
              ))}
            </div>
          )}
          {rooms.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setRoomsOpen((o) => !(o ?? (wrapRef.current?.clientWidth ?? 0) >= 640))
              }
              className="grid size-9 place-items-center rounded-full bg-white/95 shadow-card"
              aria-label="Show or hide the room list"
              aria-expanded={roomsOpen ?? undefined}
            >
              <List className="size-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => api()?.reset()}
            className="grid size-9 place-items-center rounded-full bg-white/95 shadow-card"
            aria-label="Reset view"
          >
            <RotateCcw className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            className="grid size-9 place-items-center rounded-full bg-white/95 shadow-card"
            aria-label={fullscreen ? "Exit full screen" : "Full screen"}
          >
            {fullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>
        </div>
      </div>

      {/* Room list */}
      {roomsOpen !== false && levelRooms.length > 0 && (
        <div
          className={`absolute top-14 left-3 max-h-[calc(100%-9rem)] w-44 overflow-y-auto rounded-2xl bg-white/95 p-2 shadow-card ${
            roomsOpen === null ? "hidden sm:block" : ""
          }`}
        >
          <p className="px-2 pt-1 pb-1.5 text-[10px] font-bold tracking-widest text-muted uppercase">Jump to room</p>
          {levelRooms.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => api()?.goToRoom(r.id)}
              className={`block w-full rounded-lg px-2 py-1.5 text-left text-xs font-medium transition-colors ${
                activeRoom === r.id ? "bg-ink text-white" : "text-ink hover:bg-cream"
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>
      )}

      {/* Walk controls */}
      {mode === "walk" && (
        <div className="absolute right-3 bottom-16 grid grid-cols-3 gap-1.5">
          <PadButton apiRef={apiRef} axis="t" value={1} label="Turn left">
            <RotateCcw className="size-4" />
          </PadButton>
          <PadButton apiRef={apiRef} axis="f" value={1} label="Walk forward">
            <ArrowUp className="size-5" />
          </PadButton>
          <PadButton apiRef={apiRef} axis="t" value={-1} label="Turn right">
            <RotateCw className="size-4" />
          </PadButton>
          <PadButton apiRef={apiRef} axis="s" value={-1} label="Step left">
            <ArrowLeft className="size-5" />
          </PadButton>
          <PadButton apiRef={apiRef} axis="f" value={-1} label="Walk back">
            <ArrowDown className="size-5" />
          </PadButton>
          <PadButton apiRef={apiRef} axis="s" value={1} label="Step right">
            <ArrowRight className="size-5" />
          </PadButton>
        </div>
      )}

      {/* Mode switch + hint */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-center gap-2">
        <p className="hidden rounded-full bg-ink/70 px-3 py-1 text-[11px] text-white sm:block">
          {mode === "walk" && activeRoom ? `You are in: ${rooms.find((r) => r.id === activeRoom)?.name} · ` : ""}
          {land && mode !== "walk" ? hints[mode].replace("a room to step inside", "the ground to stand there") : hints[mode]}
        </p>
        <div className="pointer-events-auto flex rounded-full bg-white/95 p-1 shadow-lift">
          {modeButtons.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => api()?.setMode(b.id)}
              aria-pressed={mode === b.id}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-colors sm:px-4 sm:text-sm ${
                mode === b.id ? "bg-ink text-white" : "text-ink/75 hover:text-ink"
              }`}
            >
              <b.icon className="size-4" />
              {b.label}
            </button>
          ))}
          {plan && ready && (
            <button
              type="button"
              onClick={openReal}
              className="inline-flex items-center gap-1.5 rounded-full bg-gold px-3 py-2 text-xs font-semibold text-white sm:px-4 sm:text-sm"
            >
              <Rotate3d className="size-4" />
              360° view
            </button>
          )}
        </div>
      </div>

      {/* 360° view, Street View style */}
      {streetOpen && (streetSource === "real" ? real : street) && (
        <div className="absolute inset-0 z-20 bg-ink has-[>.fixed]:z-[70]">
          {streetSource === "real" && real ? (
            real.tour.rooms.length > 0 ? (
              <PanoViewer key={`real-${real.key}`} tour={real.tour} title={title} />
            ) : (
              <p className="grid h-full place-items-center text-sm text-white">No real 360° photos match these rooms yet.</p>
            )
          ) : street && street.tour && street.tour.rooms.length > 0 && street.key === streetKey ? (
            <>
              <PanoViewer key={street.key} tour={street.tour} title={title} />
              {street.done < street.total && (
                <span className="absolute top-12 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-ink/80 px-3 py-1 text-[11px] font-semibold text-white">
                  <span className="size-3 animate-spin rounded-full border-2 border-gold/30 border-t-gold" />
                  Preparing the other rooms · {street.done} of {street.total} ready
                </span>
              )}
            </>
          ) : (
            <div className="grid h-full place-items-center text-center text-sm text-white">
              <div className="flex flex-col items-center gap-3">
                <span className="size-10 animate-spin rounded-full border-4 border-gold/30 border-t-gold" />
                <p className="font-semibold">Preparing the 360° view of every room…</p>
                <p className="text-xs text-white/60">
                  {street?.total ? `Room ${Math.min(street.done + 1, street.total)} of ${street.total}` : "Starting"} · built from this home&apos;s own layout
                </p>
              </div>
            </div>
          )}
          <div className="absolute top-14 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full bg-white/95 p-1 text-xs font-semibold shadow-card sm:top-3">
            {(
              [
                ["real", "Real photos"],
                ["model", "This home's layout"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={streetSource === id}
                onClick={() => (id === "real" ? openReal() : void openStreet())}
                className={`rounded-full px-3 py-1.5 transition-colors ${streetSource === id ? "bg-ink text-white" : "text-ink/70 hover:text-ink"}`}
              >
                {label}
              </button>
            ))}
            <span className="mx-1 h-4 w-px bg-ink/15" />
            <button
              type="button"
              onClick={() => setStreetOpen(false)}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-ink/70 hover:text-ink"
            >
              <X className="size-3.5" /> Close 360°
            </button>
          </div>
        </div>
      )}
    </div>
  );
}