import { readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { alertSweep } from "@/lib/alerts";
import { docs, DOCS_DIR } from "@/lib/deals";
import { log, notify } from "@/lib/events";
import { savedReminderSweep } from "@/lib/saved-reminders";
import { pullVisits } from "@/lib/visits";
import { allListings, changeListings, UPLOADS } from "@/lib/listings";
import { DATA_DIR, jsonList } from "@/lib/store";
import { allUsers, change } from "@/lib/users";

/*
 * Background jobs. Run them from the team dashboard, or every day from a scheduler calling
 * /api/cron with the CRON_SECRET (for example Vercel Cron, GitHub Actions or cron-job.org).
 */

export const JOBS = {
  alerts: {
    name: "New-home alerts",
    about:
      "Emails members about live homes matching their searches from the last 30 days.",
  },
  saved: {
    name: "Saved-home reminders",
    about:
      "Reminds members about homes they saved but haven't enquired about (after 3 hours, 2 days and 5 days), and tells them about price drops. Sends 10:00–19:30 India time only; run it every hour.",
  },
  visits: {
    name: "Site visits ↔ CRM",
    about:
      "Reads open site visits back from Auto Appy CRM and shows changes made there (new time, done, cancelled) on the website. Run it every 15 minutes.",
  },
  expire: {
    name: "Expire old listings",
    about:
      "Closes owner listings that have been live for 90 days and tells the owner.",
  },
  cleanup: {
    name: "Clean up",
    about:
      "Removes unused photos and documents, and devices not used for 30 days.",
  },
} as const;
export type Job = keyof typeof JOBS;

const runs = jsonList<{
  job: Job;
  at: string;
  ms: number;
  result: string;
  by: string;
}>("job-runs", 300);
export const jobRuns = () => runs.read();

export async function runJob(job: Job, by: string) {
  const start = Date.now();
  let result = "";
  if (job === "alerts") {
    const n = await alertSweep();
    result = `${n} member${n === 1 ? "" : "s"} told about new homes`;
  }
  if (job === "saved") {
    const n = await savedReminderSweep();
    result = `${n} member${n === 1 ? "" : "s"} reminded about saved homes`;
  }
  if (job === "visits") {
    const n = await pullVisits(() => true, 10, 200);
    result = `${n} visit${n === 1 ? "" : "s"} changed in the CRM`;
  }
  if (job === "expire") {
    const cut = Date.now() - 90 * 86_400_000;
    const expired = await changeListings((l) => {
      const out = l.filter(
        (x) =>
          x.status === "live" &&
          x.source !== "team" &&
          Date.parse(x.updatedAt) < cut,
      );
      for (const x of out) {
        x.status = "closed";
        x.note =
          "Closed after 90 days. Reopen it from My listings to show it again.";
        x.updatedAt = new Date().toISOString();
      }
      return out;
    });
    for (const x of expired)
      await notify(
        x.owner,
        `“${x.title}” was closed after 90 days. Reopen it from My listings to show it again.`,
        "/account/listings",
      );
    result = `${expired.length} listing${expired.length === 1 ? "" : "s"} closed`;
  }
  if (job === "cleanup") {
    const [listings, users, documents] = await Promise.all([
      allListings(),
      allUsers(),
      docs.read(),
    ]);
    const used = new Set([
      ...listings.flatMap((l) => l.photos),
      ...users.map((u) => u.photo).filter(Boolean),
    ]);
    const usedDocs = new Set(documents.map((d) => d.file));
    let files = 0;
    for (const [dir, keep] of [
      [UPLOADS, used],
      [DOCS_DIR, usedDocs],
    ] as const)
      for (const f of await readdir(dir).catch(() => [] as string[]))
        if (!keep.has(f)) {
          // Leave files younger than a day alone: they may belong to a listing being edited right now.
          const s = await stat(path.join(dir, f)).catch(() => undefined);
          if (s && Date.now() - s.mtimeMs > 86_400_000) {
            await unlink(path.join(dir, f)).catch(() => undefined);
            files++;
          }
        }
    const cut = Date.now() - 30 * 86_400_000;
    const devices = await change((db) => {
      let n = 0;
      for (const u of db.users) {
        const before = u.sessions?.length ?? 0;
        u.sessions = (u.sessions ?? []).filter((s) => Date.parse(s.seen) > cut);
        n += before - u.sessions.length;
      }
      return n;
    });
    result = `${files} unused file${files === 1 ? "" : "s"} and ${devices} old device${devices === 1 ? "" : "s"} removed`;
  }
  const ms = Date.now() - start;
  await runs.change(
    (l) =>
      void l.unshift({ job, at: new Date().toISOString(), ms, result, by }),
  );
  await log(by, `ran “${JOBS[job].name}”: ${result}`);
  return { result, ms };
}

/** Sizes of the data files, for the system page. */
export async function dataFiles() {
  const out: { name: string; kb: number }[] = [];
  for (const f of await readdir(DATA_DIR).catch(() => [] as string[])) {
    const s = await stat(path.join(DATA_DIR, f)).catch(() => undefined);
    if (s?.isFile()) out.push({ name: f, kb: Math.ceil(s.size / 1024) });
  }
  for (const [label, dir] of [
    ["photos", UPLOADS],
    ["documents", DOCS_DIR],
  ] as const) {
    let kb = 0;
    const list = await readdir(dir).catch(() => [] as string[]);
    for (const f of list)
      kb += Math.ceil(
        ((await stat(path.join(dir, f)).catch(() => undefined))?.size ?? 0) /
          1024,
      );
    out.push({ name: `${label}/ (${list.length} files)`, kb });
  }
  return out;
}
