import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "@/lib/store";

/* Feature switches the team can flip on the dashboard without a new release. */

export const FLAGS = {
  ownerListings: { name: "Owners can post listings", on: true },
  offers: { name: "Buyers can make offers", on: true },
  applications: { name: "Rental and home-loan applications", on: true },
  reports: { name: "Visitors can report listings", on: true },
  documents: { name: "Members can upload documents", on: true },
  signups: { name: "New accounts can be created", on: true },
} as const;
export type Flag = keyof typeof FLAGS;

const FILE = path.join(DATA_DIR, "flags.json");

export async function getFlags(): Promise<Record<Flag, boolean>> {
  const saved: Partial<Record<Flag, boolean>> = await readFile(
    FILE,
    "utf8",
  ).then(
    (s) => JSON.parse(s) as Partial<Record<Flag, boolean>>,
    () => ({}),
  );
  return Object.fromEntries(
    (Object.keys(FLAGS) as Flag[]).map((k) => [k, saved[k] ?? FLAGS[k].on]),
  ) as Record<Flag, boolean>;
}

export const flagOn = async (k: Flag) => (await getFlags())[k];

export async function setFlag(k: Flag, on: boolean) {
  const all = await getFlags();
  all[k] = on;
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(FILE, JSON.stringify(all, null, 2));
  return all;
}
