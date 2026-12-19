"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  ArrowUpRight,
  Info,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import type { PanoRoom, PanoTour } from "@/lib/panoramas";

/** Unit direction for a point on the photo (u, v as fractions of width/height). */
function dir(u: number, v: number) {
  const lon = u * Math.PI * 2;
  const theta = v * Math.PI;
  return new THREE.Vector3(
    Math.cos(lon) * Math.sin(theta),
    Math.cos(theta),
    Math.sin(lon) * Math.sin(theta),
  );
}

type View = { lon: number; lat: number; fov: number };
type Engine = {
  setRoom: (room: PanoRoom) => void;
  reset: () => void;
  setAuto: (on: boolean) => void;
};

const MIN_FOV = 35;
const MAX_FOV = 100;

/** Starting zoom: about 100° across on wide screens, a bit wider than a portrait phone would give by default. */
function baseFov(aspect: number) {
  const h = THREE.MathUtils.degToRad(aspect >= 1 ? 100 : 75);
  return THREE.MathUtils.clamp(
    THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(h / 2) / aspect)),
    55,
    MAX_FOV,
  );
}

/**
 * Realistic 360° photo tour: drag to look around, scroll or pinch to zoom,
 * click the door markers (or the room strip) to move between rooms.
 */
export default function PanoViewer({
  tour,
  title,
}: {
  tour: PanoTour;
  title: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const [roomId, setRoomId] = useState(tour.rooms[0].id);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState<string | null>(null);
  const [auto, setAuto] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const room = tour.rooms.find((r) => r.id === roomId) ?? tour.rooms[0];
  const nameOf = (id: string) =>
    tour.rooms.find((r) => r.id === id)?.name ?? id;

  // ---------- Renderer, camera, controls and render loop (once) ----------
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const canvasHost = box.querySelector<HTMLDivElement>("[data-canvas]")!;

    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    canvasHost.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.cursor = "grab";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 100);
    const geometry = new THREE.SphereGeometry(50, 64, 40);
    geometry.scale(-1, 1, 1);
    const material = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const sphere = new THREE.Mesh(geometry, material);
    scene.add(sphere);

    const loader = new THREE.TextureLoader();
    const cache = new Map<string, Promise<THREE.Texture>>();
    const load = (src: string) => {
      let p = cache.get(src);
      if (!p) {
        p = loader
          .loadAsync(src)
          .then((t) => {
            t.colorSpace = THREE.SRGBColorSpace;
            t.anisotropy = renderer.capabilities.getMaxAnisotropy();
            return t;
          })
          .catch(() => {
            // The browser rejects with an Event (not an Error) when a photo cannot load.
            cache.delete(src);
            throw new Error("photo failed to load");
          });
        cache.set(src, p);
      }
      return p;
    };

    const view: View = { lon: 0, lat: 0, fov: 75 };
    let autoOn = true;
    let lastInteract = 0;
    let token = 0;
    let fade = 0; // 1 = fully covered by the fade overlay
    let currentStart = 0.5;
    const fadeEl = box.querySelector<HTMLDivElement>("[data-fade]")!;

    let zoomed = false;
    const lookAtUV = (u: number) => {
      view.lon = u * 360;
      view.lat = -3;
      view.fov = baseFov(camera.aspect);
      zoomed = false;
    };

    const engine: Engine = {
      setRoom(r) {
        const my = ++token;
        fade = 1;
        fadeEl.style.opacity = "1";
        setLoading(true);
        setFailed(null);
        load(r.src)
          .then((tex) => {
          if (my !== token) return;
          material.map = tex;
          material.needsUpdate = true;
          currentStart = r.start;
          lookAtUV(r.start);
          setLoading(false);
          fade = 0;
          fadeEl.style.opacity = "0";
          // Warm up the rooms you can walk to next.
          for (const h of r.hotspots) {
            const next = tour.rooms.find((x) => x.id === h.to);
            if (next) load(next.src).catch(() => {});
          }
          })
          .catch(() => {
            if (my !== token) return;
            setLoading(false);
            setFailed(r.id);
            fadeEl.style.opacity = "0";
          });
      },
      reset() {
        lookAtUV(currentStart);
      },
      setAuto(on) {
        autoOn = on;
        lastInteract = 0;
      },
    };
    engineRef.current = engine;

    // ---------- Pointer controls ----------
    const pointers = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const onDown = (e: PointerEvent) => {
      renderer.domElement.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      renderer.domElement.style.cursor = "grabbing";
      lastInteract = performance.now();
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };
    const onMove = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      lastInteract = performance.now();
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch)
          view.fov = THREE.MathUtils.clamp(
            view.fov * (pinch / d),
            MIN_FOV,
            MAX_FOV,
          );
        zoomed = true;
        pinch = d;
        return;
      }
      const k = (0.12 * view.fov) / 75;
      view.lon -= (e.clientX - prev.x) * k;
      view.lat = THREE.MathUtils.clamp(
        view.lat + (e.clientY - prev.y) * k,
        -85,
        85,
      );
    };
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      pinch = 0;
      if (pointers.size === 0) renderer.domElement.style.cursor = "grab";
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      lastInteract = performance.now();
      view.fov = THREE.MathUtils.clamp(
        view.fov + e.deltaY * 0.04,
        MIN_FOV,
        MAX_FOV,
      );
      zoomed = true;
    };
    const onKey = (e: KeyboardEvent) => {
      const step = {
        ArrowLeft: [-5, 0],
        ArrowRight: [5, 0],
        ArrowUp: [0, 4],
        ArrowDown: [0, -4],
      }[e.key];
      if (!step) return;
      e.preventDefault();
      lastInteract = performance.now();
      view.lon += step[0];
      view.lat = THREE.MathUtils.clamp(view.lat + step[1], -85, 85);
    };
    const el = renderer.domElement;
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    box.addEventListener("keydown", onKey);

    // ---------- Resize ----------
    const resize = () => {
      const w = canvasHost.clientWidth;
      const h = canvasHost.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      if (!zoomed) view.fov = baseFov(camera.aspect);
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvasHost);
    resize();

    // Stop drawing while the viewer is scrolled out of sight or the tab is hidden.
    let onScreen = true;
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
    });
    io.observe(box);

    // ---------- Loop: camera, auto-rotate, hotspot positions ----------
    const target = new THREE.Vector3();
    const v = new THREE.Vector3();
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!onScreen || document.hidden) return;
      if (autoOn && fade === 0 && now - lastInteract > 4000)
        view.lon += dt * 2.2;
      if (camera.fov !== view.fov) {
        camera.fov = view.fov;
        camera.updateProjectionMatrix();
      }
      const lat = THREE.MathUtils.degToRad(view.lat);
      const lon = THREE.MathUtils.degToRad(view.lon);
      target.set(
        Math.cos(lon) * Math.cos(lat),
        Math.sin(lat),
        Math.sin(lon) * Math.cos(lat),
      );
      camera.lookAt(target);
      renderer.render(scene, camera);

      const w = canvasHost.clientWidth;
      const h = canvasHost.clientHeight;
      box.querySelectorAll<HTMLElement>("[data-hs]").forEach((spot) => {
        v.copy(
          dir(Number(spot.dataset.u), Number(spot.dataset.v)),
        ).multiplyScalar(10);
        const ahead = v.dot(target) > 0;
        v.project(camera);
        const show =
          ahead && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && fade === 0;
        spot.style.opacity = show ? "1" : "0";
        spot.style.pointerEvents = show ? "auto" : "none";
        spot.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -50%)`;
      });
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", onWheel);
      box.removeEventListener("keydown", onKey);
      engineRef.current = null;
      for (const p of cache.values()) void p.then((t) => t.dispose());
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      el.remove();
    };
  }, [tour]);

  // ---------- Room changes ----------
  useEffect(() => {
    const r = tour.rooms.find((x) => x.id === roomId);
    if (r) engineRef.current?.setRoom(r);
  }, [roomId, tour]);

  useEffect(() => {
    engineRef.current?.setAuto(auto);
  }, [auto]);

  // ---------- Fullscreen (CSS based, works on phones) ----------
  useEffect(() => {
    if (!fullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && setFullscreen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [fullscreen]);

  const iconBtn =
    "grid size-10 place-items-center rounded-full bg-white/90 text-ink shadow-card backdrop-blur hover:bg-white";

  return (
    <div
      ref={boxRef}
      tabIndex={0}
      aria-label={`360° photo tour of ${title}`}
      className={`overflow-hidden bg-ink outline-none select-none ${fullscreen ? "fixed inset-0 z-[70]" : "relative h-full w-full rounded-2xl"}`}
    >
      <div data-canvas className="absolute inset-0" />
      <div
        data-fade
        className="pointer-events-none absolute inset-0 bg-ink transition-opacity duration-500"
        style={{ opacity: 1 }}
      />

      {/* Door markers */}
      <div className="pointer-events-none absolute inset-0">
        {room.hotspots.map((h) => (
          <button
            key={`${room.id}-${h.to}`}
            type="button"
            data-hs
            data-u={h.u}
            data-v={h.v}
            onClick={() => setRoomId(h.to)}
            className="group absolute top-0 left-0 flex flex-col items-center gap-1.5 opacity-0 transition-opacity"
            aria-label={`Go to ${nameOf(h.to)}`}
          >
            <span className="grid size-12 place-items-center rounded-full border-2 border-white bg-white/25 shadow-lift backdrop-blur-sm transition group-hover:scale-110 group-hover:bg-gold">
              <ArrowUpRight className="size-5 text-white" />
            </span>
            <span className="rounded-full bg-ink/80 px-3 py-1 text-xs font-semibold whitespace-nowrap text-white">
              {nameOf(h.to)}
            </span>
          </button>
        ))}
      </div>

      {/* Top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3">
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <span className="rounded-full bg-ink/85 px-3 py-1.5 text-xs font-semibold text-white">
            {title} · {room.name}
          </span>
          {room.sample === false && (
            <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white">
              <Info className="size-3.5" /> Real 360° photo of this home
            </span>
          )}
          {(room.sample ?? tour.sample) && (
            <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-ink">
              <Info className="size-3.5 text-gold" /> Real photos of similar
              rooms (sample), not this exact home
            </span>
          )}
        </div>
        <div className="pointer-events-auto flex gap-2">
          <button
            type="button"
            onClick={() => setAuto((a) => !a)}
            className={iconBtn}
            aria-label={auto ? "Stop auto-rotate" : "Auto-rotate"}
          >
            {auto ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
          <button
            type="button"
            onClick={() => engineRef.current?.reset()}
            className={iconBtn}
            aria-label="Reset view"
          >
            <RotateCcw className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            className={iconBtn}
            aria-label={fullscreen ? "Exit full screen" : "Full screen"}
          >
            {fullscreen ? (
              <Minimize2 className="size-4" />
            ) : (
              <Maximize2 className="size-4" />
            )}
          </button>
        </div>
      </div>

      {failed && !loading && (
        <div className="absolute inset-0 grid place-items-center bg-ink/60 p-4">
          <div className="max-w-xs rounded-2xl bg-white p-5 text-center text-sm text-ink shadow-lg">
            <p className="font-medium">This room&apos;s photo didn&apos;t load.</p>
            <p className="mt-1 text-muted">
              Check your connection and try again.
            </p>
            <button
              type="button"
              onClick={() => engineRef.current?.setRoom(room)}
              className="mt-3 rounded-full bg-ink px-4 py-2 font-medium text-white"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {loading && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="rounded-full bg-white/90 px-4 py-2 text-sm font-medium text-ink">
            Loading {room.name}…
          </span>
        </div>
      )}

      {/* Room strip */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent p-3 pt-10">
        <p className="mb-2 text-center text-[11px] text-white/80">
          Drag to look around · scroll or pinch to zoom · tap the arrows to walk
          into the next room
        </p>
        <div className="overflow-x-auto pb-1">
          <div className="mx-auto flex w-max gap-2">
            {tour.rooms.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRoomId(r.id)}
                aria-current={r.id === room.id}
                className={`relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition sm:h-16 sm:w-32 ${
                  r.id === room.id
                    ? "border-gold"
                    : "border-white/40 hover:border-white"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- small static preview */}
                <img
                  src={r.preview}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <span className="absolute inset-x-0 bottom-0 bg-ink/70 px-1 py-0.5 text-[10px] font-semibold text-white">
                  {r.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
