import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { areas } from "@/data/areas";
import { getProperty } from "@/data/properties";
import { img } from "@/lib/images";
import { UPLOADS, getListing } from "@/lib/listings";
import { planFor } from "@/lib/plan-generator";
import { listingText, tourStyleOf } from "@/lib/tour-for";
import { tourStyleFor, viewLabels, type FurnishLevel, type TourStyle } from "@/lib/tour-style";
import type { FloorPlan, Room } from "@/lib/types";

/* Photo-real room pictures. The 3D tour renders each room; an AI image model (OpenAI Images,
   "edits") turns that render into a realistic photo that keeps the same room, camera and furniture.
   The prompt is written here from the listing itself, never by the browser. Each photo is made
   once and kept in .data/room-photos/, so a room costs one generation however often it is viewed. */

const DIR = path.join(path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR || ".data"), "room-photos");
/** Bump when the prompt changes, so old photos are made again. */
const PROMPT_VERSION = 2;
export const PHOTO_FILE = /^[0-9a-f]{40}\.jpg$/;

export const roomPhotosEnabled = () => Boolean(process.env.OPENAI_API_KEY);

export type PhotoSubject = {
  key: string;
  plan: FloorPlan;
  style: TourStyle;
  type: string;
  beds: number;
  place: string;
  premium: boolean;
  /** The listing's own photos: which room each shows (from the photo's name) and where it is. */
  photos: { room: string; src: string }[];
};

// Which kind of room a listing photo shows, from its name in lib/images.ts.
const photoNames = new Map(Object.entries(img).map(([name, url]) => [url, name]));
const roomOfPhoto = (src: string) => {
  const n = (photoNames.get(src) ?? "").toLowerCase();
  if (/kitchen/.test(n)) return "kitchen";
  if (/bath/.test(n)) return "bath";
  if (/bed/.test(n)) return "bed";
  if (/office/.test(n) && !/tower|glass|dusk|blue|open/.test(n)) return "study";
  if (/living/.test(n)) return "living";
  return "other";
};
const refRoom: Partial<Record<Room["type"], string>> = {
  living: "living",
  dining: "living",
  lounge: "living",
  hall: "living",
  kitchen: "kitchen",
  laundry: "kitchen",
  bedroom: "bed",
  closet: "bed",
  office: "study",
  bathroom: "bath",
  powder: "bath",
};

/** The listing's own photo closest to this room, as a style reference for the AI. */
async function referenceFor(s: PhotoSubject, room: Room): Promise<{ blob: Blob; same: boolean } | undefined> {
  const want = refRoom[room.type];
  const exact = want ? s.photos.find((p) => p.room === want) : undefined;
  const pick = exact ?? s.photos.find((p) => p.room !== "other") ?? s.photos[1] ?? s.photos[0];
  if (!pick) return undefined;
  try {
    if (pick.src.startsWith("https://images.unsplash.com/")) {
      const res = await fetch(`${pick.src}?w=1024&q=80&fm=jpg`, { signal: AbortSignal.timeout(20_000) });
      if (!res.ok) return undefined;
      return { blob: new Blob([await res.arrayBuffer()], { type: "image/jpeg" }), same: Boolean(exact) };
    }
    if (/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(pick.src)) {
      const data = await readFile(path.join(UPLOADS, pick.src));
      const ext = pick.src.split(".").pop();
      return { blob: new Blob([new Uint8Array(data)], { type: ext === "jpg" ? "image/jpeg" : `image/${ext}` }), same: false };
    }
  } catch {
    // no reference: the prompt alone still works
  }
  return undefined;
}

const cityName = (slug: string) => slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const placeOf = (areaSlug: string) => {
  const a = areas.find((x) => x.slug === areaSlug);
  return a ? `${a.name}, ${cityName(a.city)}` : "India";
};

/** The home a photo is for, rebuilt on the server from the listing. */
export { referenceFor };

export async function photoSubject(kind: string, id: string): Promise<PhotoSubject | null> {
  if (kind === "property") {
    const p = getProperty(id);
    if (!p?.floorPlan || p.land) return null;
    const text = listingText(p);
    return {
      key: `p:${p.slug}`,
      plan: p.floorPlan,
      style: tourStyleOf(p),
      type: p.type,
      beds: p.beds,
      place: placeOf(p.area),
      premium: (p.purpose === "rent" ? p.price >= 150_000 : p.price >= 30_000_000) || /luxur|premium|penthouse|villa/i.test(text),
      photos: p.images.map((src) => ({ room: roomOfPhoto(src), src })),
    };
  }
  if (kind === "owner") {
    const l = await getListing(id);
    if (!l || l.status !== "live") return null;
    const text = `${l.title} · ${l.description}`;
    const plan = planFor({ type: l.type, beds: l.beds, baths: l.baths, sqft: l.sqft, text });
    if (!plan) return null;
    return {
      key: `o:${l.id}`,
      plan,
      style: tourStyleFor({ id: l.id, type: l.type, furnishing: l.furnishing, floor: l.floor, text }),
      type: l.type,
      beds: l.beds,
      place: placeOf(l.area),
      premium: (l.purpose === "rent" ? l.price >= 150_000 : l.price >= 30_000_000) || /luxur|premium|penthouse|villa/i.test(text),
      photos: l.photos.map((src) => ({ room: "other", src })),
    };
  }
  return null;
}

const roomWords: Partial<Record<Room["type"], string>> = {
  living: "a living room",
  dining: "a dining area",
  kitchen: "a kitchen",
  bedroom: "a bedroom",
  bathroom: "a bathroom",
  powder: "a powder room",
  closet: "a walk-in closet",
  laundry: "a utility / laundry area",
  office: "a home study",
  lounge: "a family lounge",
  hall: "an entrance foyer and passage",
  balcony: "a balcony",
  terrace: "an open terrace",
  pool: "a private pool deck",
};

const furnishWords: Record<FurnishLevel, string> = {
  unfurnished:
    "The home is unfurnished: the room is empty, with no loose furniture, no rugs, no plants and no decor; only the built-in fittings visible in the render (kitchen platform and sink, bathroom fittings, switches, lights).",
  semi: "The home is semi-furnished: built-in wardrobes, modular kitchen, ceiling fans or lights and ACs as in the render, but no sofas, beds, tables or decor unless they are in the render.",
  full: "The home is fully furnished, with exactly the furniture shown in the render, styled tastefully with soft furnishings.",
};

export function buildPrompt(s: PhotoSubject, room: Room, furnish: FurnishLevel, ref?: { same: boolean }) {
  const st = s.style;
  const floor = st.floor === "marble" ? "polished Italian marble" : st.floor === "wood" ? "warm engineered wooden" : "glossy vitrified tile";
  const outdoor = room.type === "balcony" || room.type === "terrace" || room.type === "pool";
  const view =
    s.plan.setting === "apartment" && st.storey > 0
      ? `${viewLabels[st.view]} seen from the ${st.storey}th floor`
      : st.view === "garden"
        ? "a green garden"
        : viewLabels[st.view];
  return [
    "Turn this 3D render into a real photograph of the same room, as taken by a professional real-estate photographer for a property listing.",
    "Keep exactly the same room shape, camera position, lens and angle, the same walls, doors and windows, and the same position, size and type of every object. Do not add or remove furniture, do not move anything, do not change the layout.",
    `It is ${roomWords[room.type] ?? "a room"} ("${room.name}") in a ${s.beds ? `${s.beds} BHK ` : ""}${s.type} in ${s.place}, India, with a ${s.premium ? "premium, luxury" : "good-quality, modern mid-range"} Indian finish.`,
    furnish === "unfurnished" || !outdoor ? furnishWords[furnish] : "",
    outdoor ? `Outdoor space with ${s.premium ? "stone or deck" : "anti-skid tile"} flooring and glass railings.` : `Flooring: ${floor}. Walls: smooth painted plaster in a soft off-white. Ceiling: white with recessed lights.`,
    st.ac === "vrv" && !outdoor ? "Ceiling cassette air-conditioning." : st.ac === "split" && !outdoor ? "Wall-mounted split AC units." : "",
    `Through the windows and glass doors: ${view}, in bright, natural daylight.`,
    ref
      ? `The second image is a real photo from this home's listing${ref.same ? " of this kind of room" : ""}. Use it only as a reference for the colour palette, materials, finishes and furniture style; do not copy its layout, camera angle or view, and keep the layout of the first image.`
      : "",
    "Photorealistic, natural light and soft shadows, true-to-life materials and textures, straight vertical lines, crisp focus, wide-angle interior photography. No people, no text, no watermark, no logos.",
  ]
    .filter(Boolean)
    .join(" ");
}

const planHash = (plan: FloorPlan) =>
  createHash("sha1").update(JSON.stringify(plan.rooms.map((r) => [r.id, r.x, r.z, r.w, r.d]))).digest("hex").slice(0, 12);

export const photoFile = (s: PhotoSubject, roomId: string, furnish: FurnishLevel) =>
  createHash("sha1")
    .update([PROMPT_VERSION, s.key, planHash(s.plan), roomId, furnish, process.env.OPENAI_IMAGE_MODEL || ""].join("|"))
    .digest("hex") + ".jpg";

export const readPhoto = (file: string) => readFile(path.join(DIR, file)).catch(() => undefined);

// ---------- Spending guard ----------
// Photos are made once and kept, but a busy day or a crawler could still run up the bill.
const today = () => new Date().toISOString().slice(0, 10);
let day = today();
let madeToday = 0;
const perIp = new Map<string, number>();
export function allowGeneration(ip: string) {
  if (day !== today()) {
    day = today();
    madeToday = 0;
    perIp.clear();
  }
  const dailyCap = Number(process.env.ROOM_PHOTO_DAILY_LIMIT) || 150;
  const ipCap = Number(process.env.ROOM_PHOTO_PER_VISITOR_LIMIT) || 40;
  if (madeToday >= dailyCap || (perIp.get(ip) ?? 0) >= ipCap) return false;
  madeToday++;
  perIp.set(ip, (perIp.get(ip) ?? 0) + 1);
  return true;
}

const pending = new Map<string, Promise<string>>();

/** Makes the photo (once; concurrent requests for the same room share one call). */
export function makePhoto(file: string, render: Blob, prompt: string, ref?: Blob) {
  const running = pending.get(file);
  if (running) return running;
  const job = (async () => {
    const form = new FormData();
    form.append("model", process.env.OPENAI_IMAGE_MODEL || "gpt-image-2");
    if (ref) {
      form.append("image[]", render, "render.jpg");
      form.append("image[]", ref, "listing-photo.jpg");
    } else form.append("image", render, "render.jpg");
    form.append("prompt", prompt);
    form.append("size", "1536x1024");
    form.append("quality", process.env.OPENAI_IMAGE_QUALITY || "medium");
    form.append("output_format", "jpeg");
    form.append("n", "1");
    const res = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: form,
      signal: AbortSignal.timeout(170_000),
    });
    const body = (await res.json().catch(() => ({}))) as { data?: { b64_json?: string }[]; error?: { message?: string } };
    const b64 = body.data?.[0]?.b64_json;
    if (!res.ok || !b64) throw new Error(`Image API ${res.status}: ${body.error?.message ?? "no image returned"}`);
    await mkdir(DIR, { recursive: true });
    await writeFile(path.join(DIR, file), Buffer.from(b64, "base64"));
    return file;
  })().finally(() => pending.delete(file));
  pending.set(file, job);
  return job;
}
