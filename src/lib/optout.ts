import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/*
 * WhatsApp numbers that replied STOP. Nothing more is ever sent to them until they reply START.
 * Kept in a small JSON file (WHATSAPP_OPTOUT_FILE, default .data/whatsapp-optout.json). On hosting
 * that wipes files between deploys, point it at a disk that is kept.
 */

const FILE = path.resolve(
  /*turbopackIgnore: true*/
  process.env.WHATSAPP_OPTOUT_FILE || ".data/whatsapp-optout.json",
);

type Entry = { at: string; said: string };
let queue = Promise.resolve();

/*
 * Read fresh every time: the form and the webhook can run as separate copies of the code, so a list
 * kept in memory by one would not see a STOP recorded by the other.
 */
const load = () =>
  readFile(FILE, "utf8").then(
    (s) => JSON.parse(s) as Record<string, Entry>,
    () => ({}) as Record<string, Entry>,
  );

/** Writes one change at a time, so two replies at once cannot lose each other. */
function save(change: (list: Record<string, Entry>) => void) {
  queue = queue.then(async () => {
    const list = await load();
    change(list);
    await mkdir(path.dirname(FILE), { recursive: true });
    await writeFile(FILE, JSON.stringify(list, null, 2));
  });
  return queue;
}

export async function isOptedOut(number: string) {
  return Boolean((await load())[number]);
}

export const optOut = (number: string, said: string) =>
  save((list) => {
    list[number] = { at: new Date().toISOString(), said: said.slice(0, 40) };
  });

export const optIn = (number: string) =>
  save((list) => {
    delete list[number];
  });

const STOP = new Set([
  "stop",
  "stop promotions",
  "unsubscribe",
  "cancel",
  "end",
  "quit",
  "opt out",
  "optout",
  "stop all",
  "band",
  "band karo",
  "बंद",
  "बंद करो",
  "रोको",
]);
const START = new Set(["start", "subscribe", "unstop", "opt in", "resume"]);

/** "stop" when the reply asks to stop messages, "start" to get them again. */
export function readKeyword(text: string) {
  const t = text
    .trim()
    .toLowerCase()
    .replace(/[.!\s]+$/u, "")
    .replace(/\s+/g, " ");
  if (STOP.has(t)) return "stop" as const;
  if (START.has(t)) return "start" as const;
}
