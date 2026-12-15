import {
  PHOTO_FILE,
  allowGeneration,
  buildPrompt,
  makePhoto,
  photoFile,
  photoSubject,
  readPhoto,
  referenceFor,
  roomPhotosEnabled,
} from "@/lib/room-photos";
import type { FurnishLevel } from "@/lib/tour-style";

const LEVELS: FurnishLevel[] = ["unfurnished", "semi", "full"];
const MAX_RENDER = 4 * 1024 * 1024;

/** GET ?f=<file>.jpg serves a photo that was already made. */
export async function GET(req: Request) {
  const f = new URL(req.url).searchParams.get("f") ?? "";
  if (!PHOTO_FILE.test(f)) return new Response("Not found", { status: 404 });
  const data = await readPhoto(f);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/**
 * POST (form): kind ("property" | "owner"), id, room, furnish, and optionally render (the 3D
 * tour's JPEG of that room). Answers { url } when the photo exists or was just made,
 * { missing: true } when it does not exist and no render was sent, or an error.
 */
export async function POST(req: Request) {
  if (!roomPhotosEnabled()) return Response.json({ error: "not-configured" }, { status: 503 });
  const form = await req.formData().catch(() => null);
  if (!form) return Response.json({ error: "bad-request" }, { status: 400 });
  const kind = String(form.get("kind") ?? "");
  const id = String(form.get("id") ?? "").slice(0, 120);
  const roomId = String(form.get("room") ?? "").slice(0, 80);
  const furnish = String(form.get("furnish") ?? "") as FurnishLevel;
  if (!LEVELS.includes(furnish)) return Response.json({ error: "bad-request" }, { status: 400 });

  const subject = await photoSubject(kind, id);
  const room = subject?.plan.rooms.find((r) => r.id === roomId);
  if (!subject || !room) return Response.json({ error: "not-found" }, { status: 404 });

  const file = photoFile(subject, room.id, furnish);
  const url = `/api/room-photos?f=${file}`;
  if (await readPhoto(file)) return Response.json({ url });

  const render = form.get("render");
  if (!(render instanceof Blob)) return Response.json({ missing: true });
  if (render.size > MAX_RENDER || !/^image\/(jpeg|png)$/.test(render.type))
    return Response.json({ error: "bad-image" }, { status: 400 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!allowGeneration(ip)) return Response.json({ error: "limit" }, { status: 429 });

  try {
    const ref = await referenceFor(subject, room);
    await makePhoto(file, render, buildPrompt(subject, room, furnish, ref), ref?.blob);
    return Response.json({ url });
  } catch (e) {
    console.error("[room-photos]", e instanceof Error ? e.message : e);
    return Response.json({ error: "failed" }, { status: 502 });
  }
}
