import { readFile } from "node:fs/promises";
import path from "node:path";
import { PHOTO_NAME, UPLOADS } from "@/lib/listings";

const types: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

/** Serves owner-uploaded listing photos. */
export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/uploads/[file]">,
) {
  const { file } = await ctx.params;
  if (!PHOTO_NAME.test(file)) return new Response("Not found", { status: 404 });
  const data = await readFile(path.join(UPLOADS, file)).catch(() => undefined);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": types[file.split(".").pop()!],
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
