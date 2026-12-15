import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { areas } from "@/data/areas";
import { typeLabels } from "@/lib/format";
import {
  CSV_COLUMNS,
  FACING,
  FURNISHING,
  MAX_PHOTOS,
  POSSESSION,
  type OwnerListing,
} from "@/lib/listing-types";
import type { PropertyType } from "@/lib/types";

/* Owner listings and their photos, kept in files next to the accounts (.data/). Use a database and
   object storage (S3, R2, Cloudinary…) before running on more than one server. */

const DIR = path.resolve(
  /*turbopackIgnore: true*/ process.env.DATA_DIR || ".data",
);
const FILE = path.join(DIR, "listings.json");
export const UPLOADS = path.join(DIR, "uploads");

let queue = Promise.resolve();
const load = () =>
  readFile(FILE, "utf8").then(
    (s) => JSON.parse(s) as OwnerListing[],
    () => [] as OwnerListing[],
  );

export function changeListings<T>(
  fn: (list: OwnerListing[]) => T | Promise<T>,
) {
  const run = queue.then(async () => {
    const list = await load();
    const out = await fn(list);
    await mkdir(DIR, { recursive: true });
    await writeFile(FILE, JSON.stringify(list, null, 2));
    return out;
  });
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export const allListings = load;
export const liveListings = async () =>
  (await load())
    .filter((l) => l.status === "live")
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
export const getListing = async (id: string) =>
  (await load()).find((l) => l.id === id);

const text = (v: unknown, max: number) =>
  typeof v === "string"
    ? v
        .replace(/[\u0000-\u0008\u000b-\u001f]/g, "")
        .trim()
        .slice(0, max)
    : "";
const num = (v: unknown, min: number, max: number) => {
  const n = Math.round(Number(String(v ?? "").replace(/[,₹\s]/g, "")));
  return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
};
const oneOf = (v: unknown, list: string[]) =>
  typeof v === "string" && list.includes(v) ? v : "";

/** Checks the fields an owner sent. Returns the clean fields, or a message and the field at fault. */
export function cleanListing(
  b: Record<string, unknown>,
):
  | {
      ok: true;
      fields: Omit<
        OwnerListing,
        | "id"
        | "owner"
        | "ownerName"
        | "status"
        | "photos"
        | "createdAt"
        | "updatedAt"
        | "note"
      >;
    }
  | { ok: false; error: string; field: string } {
  const purpose = b.purpose === "rent" ? "rent" : "sale";
  const type = (
    Object.keys(typeLabels).includes(String(b.type)) ? b.type : ""
  ) as PropertyType;
  if (!type)
    return { ok: false, error: "Choose the property type.", field: "type" };
  const area = areas.some((a) => a.slug === b.area) ? String(b.area) : "";
  if (!area) return { ok: false, error: "Choose the locality.", field: "area" };
  const price = num(b.price, purpose === "rent" ? 1000 : 100000, 5_000_000_000);
  if (!price)
    return {
      ok: false,
      error:
        purpose === "rent"
          ? "Enter the monthly rent in rupees (at least ₹1,000)."
          : "Enter the price in rupees (at least ₹1,00,000).",
      field: "price",
    };
  const sqft = num(b.sqft, 50, 500_000);
  if (!sqft)
    return {
      ok: false,
      error: "Enter the carpet area in sq ft.",
      field: "sqft",
    };
  const title = text(b.title, 90);
  if (title.length < 8)
    return {
      ok: false,
      error: "Give the listing a title (at least 8 characters).",
      field: "title",
    };
  const description = text(b.description, 3000);
  if (description.length < 40)
    return {
      ok: false,
      error:
        "Describe the home in a few sentences (at least 40 characters), or press “Write it for me”.",
      field: "description",
    };
  if (/https?:\/\/|www\.|<[a-z]/i.test(description + title))
    return {
      ok: false,
      error: "Please don't put links or code in the title or description.",
      field: "description",
    };
  return {
    ok: true,
    fields: {
      title,
      purpose,
      type,
      area,
      address: text(b.address, 160),
      price,
      beds: num(b.beds, 0, 20) ?? 0,
      baths: num(b.baths, 0, 20) ?? 0,
      sqft,
      floor: text(b.floor, 20),
      facing: oneOf(b.facing, FACING),
      furnishing: oneOf(b.furnishing, FURNISHING),
      possession: oneOf(b.possession, POSSESSION) || "Ready to move",
      description,
    },
  };
}

export function newListing(
  owner: { id: string; name: string },
  fields: ReturnType<typeof cleanListing> & { ok: true },
): OwnerListing {
  const now = new Date().toISOString();
  return {
    id: randomUUID().slice(0, 8),
    owner: owner.id,
    ownerName: owner.name,
    status: "draft",
    photos: [],
    createdAt: now,
    updatedAt: now,
    ...fields.fields,
  };
}

/* ---- Photos ---- */

const kinds: [string, (b: Buffer) => boolean][] = [
  ["jpg", (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  [
    "png",
    (b) =>
      b
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  ],
  [
    "webp",
    (b) =>
      b.subarray(0, 4).toString() === "RIFF" &&
      b.subarray(8, 12).toString() === "WEBP",
  ],
];

/** Saves an uploaded photo after checking its real file type from its first bytes. */
export async function savePhoto(file: File) {
  if (file.size > 6 * 1024 * 1024)
    return { error: "Each photo must be under 6 MB." };
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = kinds.find(([, test]) => test(buf))?.[0];
  if (!ext) return { error: "Photos must be JPG, PNG or WebP." };
  const name = `${randomUUID()}.${ext}`;
  await mkdir(UPLOADS, { recursive: true });
  await writeFile(path.join(UPLOADS, name), buf);
  return { name };
}

export const PHOTO_NAME = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;
export async function deletePhoto(name: string) {
  if (PHOTO_NAME.test(name))
    await unlink(path.join(UPLOADS, name)).catch(() => undefined);
}
export { MAX_PHOTOS };

/* ---- CSV ---- */

const cell = (v: unknown) => {
  const s = String(v ?? "");
  // Leading = + - @ would run as a formula in Excel; prefix a quote so it stays text.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
export const toCsv = (
  rows: Record<string, unknown>[],
  cols: readonly string[],
) =>
  "\ufeff" +
  [
    cols.join(","),
    ...rows.map((r) => cols.map((c) => cell(r[c])).join(",")),
  ].join("\r\n");
export const listingsCsv = (list: OwnerListing[]) => toCsv(list, CSV_COLUMNS);

/** Reads CSV text (quoted fields, commas and new lines inside quotes) into rows keyed by the header. */
export function parseCsv(textIn: string) {
  const src = textIn.replace(/^\ufeff/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let f = "";
  let q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '"' && src[i + 1] === '"') {
        f += '"';
        i++;
      } else if (c === '"') q = false;
      else f += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(f);
      f = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(f);
      rows.push(row);
      row = [];
      f = "";
    } else f += c;
  }
  if (f || row.length) {
    row.push(f);
    rows.push(row);
  }
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim()));
  if (!head) return [];
  const keys = head.map((h) => h.trim());
  return body.map((r) =>
    Object.fromEntries(
      keys.map((k, i) => [k, (r[i] ?? "").replace(/^'(?=[=+\-@])/, "")]),
    ),
  );
}
