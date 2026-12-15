import { randomUUID } from "node:crypto";
import { getAgent } from "@/data/agents";
import { getProperty } from "@/data/properties";
import { log, notify } from "@/lib/events";
import { formatCompactMoney } from "@/lib/format";
import { getListing } from "@/lib/listings";
import { emailMember } from "@/lib/member-mail";
import { jsonList } from "@/lib/store";
import { findById } from "@/lib/users";

/*
 * Site visits and bookings, shown to the customer on /account/homes and to employees on /staff.
 *
 * Every visit is also a "Meeting" activity in Auto Appy CRM, through the Autoappy workflow at
 * CRM_SYNC_URL (see .env.example). Changes made on the website are sent to the CRM straight away.
 * Changes made in the CRM (rescheduled, completed, cancelled) are read back by the "visits" job and
 * whenever someone opens their visits, and then shown on the website.
 */

export type VisitStatus = "requested" | "confirmed" | "done" | "cancelled";

export type Visit = {
  id: string;
  uid: string;
  name: string;
  email: string;
  phone: string;
  /** Property slug, or "o-<id>" for a listing posted on the website. */
  home: string;
  homeTitle: string;
  mode: string;
  /** ISO time with seconds and the India offset, e.g. 2026-12-20T11:00:00+05:30. */
  at: string;
  status: VisitStatus;
  note: string;
  crm?: { activity?: string; lead?: string; checked?: string; error?: string };
  history: { at: string; by: string; text: string }[];
  createdAt: string;
};

export type Booking = {
  id: string;
  uid: string;
  home: string;
  homeTitle: string;
  purpose: "sale" | "rent";
  /** How many steps are done (0 = none yet). */
  stage: number;
  amount: string;
  note: string;
  history: { at: string; by: string; text: string }[];
  createdAt: string;
  updatedAt: string;
};

export const BOOKING_STEPS = {
  sale: [
    "Token paid – home reserved",
    "Agreement for sale signed",
    "Home loan approved",
    "Registration done",
    "Keys handed over",
  ],
  rent: [
    "Token paid – home reserved",
    "Rent agreement signed",
    "Deposit paid",
    "Moved in",
  ],
} as const;

export const visits = jsonList<Visit>("visits", 20000);
export const bookings = jsonList<Booking>("bookings", 20000);

export async function homeLabel(slug: string) {
  const p = getProperty(slug);
  if (p)
    return {
      title: p.title,
      purpose: p.purpose,
      price: formatCompactMoney(p.price),
      href: `/properties/${p.slug}`,
      agent: p.agent ? getAgent(p.agent) : undefined,
    };
  if (slug.startsWith("o-")) {
    const l = await getListing(slug.slice(2));
    if (l)
      return {
        title: l.title,
        purpose: l.purpose,
        price: formatCompactMoney(l.price),
        href: `/owners/${l.id}`,
        agent: undefined,
      };
  }
  return undefined;
}

/** "2026-12-20T11:00" (from a date-time box, India time) → "2026-12-20T11:00:00+05:30". */
export function istIso(local: string) {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(local);
  return m ? `${m[1]}T${m[2]}:${m[3]}:00+05:30` : "";
}

/** Any ISO time → the same moment written in India time, as istIso gives it. */
export function toIst(iso: string) {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  return istIso(new Date(t + 5.5 * 3_600_000).toISOString());
}

export const whenText = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

/** A visit must be 10:00–19:00 India time, from 2 hours to 90 days ahead. */
export function visitTimeError(iso: string) {
  const t = Date.parse(iso);
  if (!iso || Number.isNaN(t)) return "Please choose a date and time.";
  if (t < Date.now() + 2 * 3_600_000)
    return "Please choose a time at least 2 hours from now.";
  if (t > Date.now() + 90 * 86_400_000)
    return "Please choose a date in the next 3 months.";
  const h = Number(toIst(iso).slice(11, 13));
  if (h < 10 || h >= 19) return "Visits run 10 am – 7 pm.";
  return "";
}

/* ---------- Auto Appy CRM (through the "Website ↔ CRM site visits" workflow) ---------- */

export const crmReady = () => Boolean(process.env.CRM_SYNC_URL);

async function crm(body: Record<string, string>) {
  const url = process.env.CRM_SYNC_URL;
  if (!url) return undefined;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25_000),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`CRM sync answered ${res.status}: ${text.slice(0, 200)}`);
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(`CRM sync sent something that isn't JSON: ${text.slice(0, 120)}`);
  }
}

const str = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : "");

/** Creates the CRM lead (once per visit) and its Meeting activity. */
async function crmCreate(v: Visit) {
  const home = await homeLabel(v.home);
  const r = await crm({
    op: "create",
    visitId: v.id,
    name: v.name,
    email: v.email,
    phone: v.phone,
    at: v.at,
    // The CRM's "add activity" step ignores a +05:30 offset, so it gets the same moment in UTC.
    atUtc: new Date(v.at).toISOString(),
    homeTitle: v.homeTitle,
    homePrice: home?.price ?? "",
    homeUrl: home?.href ?? "",
    mode: v.mode,
    note: `SITE VISIT (${v.mode})\nHome: ${v.homeTitle}${home?.price ? ` – ${home.price}` : ""}\nWhen: ${whenText(v.at)}\nCustomer: ${v.name}, ${v.phone}, ${v.email}\nWebsite visit ID: ${v.id}${v.note ? `\nNote: ${v.note}` : ""}`,
  });
  if (!r) return undefined;
  const activity = str(r.activity_id);
  if (!activity) throw new Error(`CRM did not return an activity: ${JSON.stringify(r).slice(0, 200)}`);
  return { activity, lead: str(r.lead_id) };
}

async function crmChange(activity: string, operation: "reschedule" | "complete" | "cancel", at = "") {
  const r = await crm({ op: "change", activity_id: activity, operation, at });
  if (r && r.ok === false) throw new Error(str(r.error) || "CRM refused the change");
}

/** Reads one visit's activity back from the CRM: its status and time. */
async function crmRead(activity: string) {
  const r = await crm({ op: "read", activity_id: activity });
  if (!r) return undefined;
  // The workflow returns the "Get activity follow-up context" output; accept a few shapes.
  const a = (r.activity ?? r.data ?? r) as Record<string, unknown>;
  const inner = (a.activity ?? a) as Record<string, unknown>;
  return {
    status: str(inner.status ?? a.status).toUpperCase(),
    at: str(inner.scheduled_at ?? a.scheduled_at),
  };
}

/** Sends one website change to the CRM. Failures are kept on the visit and retried by the job. */
export async function pushVisit(v: Visit, what: "create" | "reschedule" | "complete" | "cancel") {
  if (!crmReady()) return;
  try {
    if (!v.crm?.activity) {
      if (what === "cancel") return;
      const made = await crmCreate(v);
      if (made) await saveVisit(v.id, (x) => void (x.crm = { ...made, checked: new Date().toISOString() }));
      if (what === "complete" && made) await crmChange(made.activity, "complete");
      return;
    }
    if (what === "create") return;
    await crmChange(v.crm.activity, what, what === "reschedule" ? v.at : "");
    await saveVisit(v.id, (x) => void (x.crm = { ...x.crm, error: undefined, checked: new Date().toISOString() }));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[visits] CRM sync failed:", msg);
    await saveVisit(v.id, (x) => void (x.crm = { ...x.crm, error: `${what}: ${msg.slice(0, 200)}` }));
  }
}

/**
 * Reads open visits back from the CRM and applies changes made there. Checks each visit at most
 * every `minMinutes`, and at most `limit` visits per call. Returns how many changed.
 */
export async function pullVisits(filter: (v: Visit) => boolean = () => true, minMinutes = 10, limit = 25) {
  if (!crmReady()) return 0;
  const now = Date.now();
  const list = (await visits.read()).filter(
    (v) =>
      filter(v) &&
      (v.status === "requested" || v.status === "confirmed") &&
      (!v.crm?.checked || now - Date.parse(v.crm.checked) > minMinutes * 60_000),
  );
  let changed = 0;
  for (const v of list.slice(0, limit)) {
    // A visit that never reached the CRM (or failed) is sent again first.
    if (!v.crm?.activity) {
      await pushVisit(v, "create");
      continue;
    }
    try {
      const r = await crmRead(v.crm.activity);
      if (!r) continue;
      const at = r.at ? toIst(r.at) : "";
      const next: Partial<Visit> = {};
      if (r.status === "COMPLETED") next.status = "done";
      else if (r.status === "CANCELLED") next.status = "cancelled";
      if (at && Date.parse(at) !== Date.parse(v.at)) next.at = at;
      await saveVisit(v.id, (x) => {
        x.crm = { ...x.crm, checked: new Date().toISOString(), error: undefined };
        if (next.status) x.status = next.status;
        if (next.at) x.at = next.at;
        if (next.status || next.at)
          x.history.unshift({
            at: new Date().toISOString(),
            by: "Auto Appy CRM",
            text: next.status === "done" ? "Marked done in the CRM" : next.status === "cancelled" ? "Cancelled in the CRM" : `Moved to ${whenText(next.at!)} in the CRM`,
          });
      });
      if (next.status || next.at) {
        changed++;
        await tellCustomer(
          { ...v, ...next },
          next.status === "cancelled" ? "cancelled" : next.status === "done" ? "done" : "moved",
        );
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error("[visits] CRM read failed:", msg);
      await saveVisit(v.id, (x) => void (x.crm = { ...x.crm, checked: new Date().toISOString(), error: `read: ${msg.slice(0, 200)}` }));
    }
  }
  return changed;
}

/* ---------- changes ---------- */

export function saveVisit(id: string, fn: (v: Visit) => void) {
  return visits.change((l) => {
    const v = l.find((x) => x.id === id);
    if (v) fn(v);
    return v ? { ...v } : undefined;
  });
}

export async function newVisit(input: {
  uid: string;
  name: string;
  email: string;
  phone: string;
  home: string;
  mode: string;
  at: string;
  note: string;
  by: string;
}) {
  const home = await homeLabel(input.home);
  const v: Visit = {
    id: randomUUID().slice(0, 8).toUpperCase(),
    uid: input.uid,
    name: input.name,
    email: input.email,
    phone: input.phone,
    home: input.home,
    homeTitle: home?.title ?? input.home,
    mode: input.mode || "Site visit",
    at: input.at,
    status: "requested",
    note: input.note.slice(0, 500),
    history: [{ at: new Date().toISOString(), by: input.by, text: `Requested for ${whenText(input.at)}` }],
    createdAt: new Date().toISOString(),
  };
  await visits.change((l) => void l.unshift(v));
  await log(input.by, `site visit ${v.id} requested: ${v.homeTitle}, ${whenText(v.at)}`);
  await pushVisit(v, "create");
  return v;
}

const mails = {
  confirmed: (v: Visit) => ({
    subject: `Site visit confirmed: ${whenText(v.at)}`,
    heading: "Your site visit is confirmed",
    intro: `your visit to ${v.homeTitle} is confirmed for ${whenText(v.at)}. Your advisor will call you the day before.`,
  }),
  moved: (v: Visit) => ({
    subject: `New time for your site visit: ${whenText(v.at)}`,
    heading: "Your site visit has a new time",
    intro: `your visit to ${v.homeTitle} is now on ${whenText(v.at)}. If this doesn't suit you, change it from your account.`,
  }),
  cancelled: (v: Visit) => ({
    subject: `Site visit cancelled: ${v.homeTitle}`,
    heading: "Your site visit was cancelled",
    intro: `your visit to ${v.homeTitle} on ${whenText(v.at)} was cancelled. You can book a new time from your account whenever you like.`,
  }),
  done: (v: Visit) => ({
    subject: `Thanks for visiting ${v.homeTitle}`,
    heading: "Thanks for your visit",
    intro: `thank you for visiting ${v.homeTitle}. When you're ready to book it, your advisor will guide you through the next steps, and you can follow every step in your account.`,
  }),
};

/** In-site notice and email to the customer about a change made by the team or the CRM. */
export async function tellCustomer(v: Visit, what: keyof typeof mails) {
  const m = mails[what](v);
  await notify(v.uid, m.subject, "/account/homes");
  const u = await findById(v.uid);
  if (u)
    await emailMember(u, {
      ...m,
      eyebrow: "Site visit",
      rows: [
        ["Home", v.homeTitle],
        ["When", whenText(v.at)],
        ["Type", v.mode],
        ["Visit ID", v.id],
      ],
      button: { label: "See my visits", path: "/account/homes" },
    }).catch((e) => console.error("[visits] email failed:", e instanceof Error ? e.message : e));
}

export async function tellBooking(b: Booking, text: string) {
  await notify(b.uid, `${b.homeTitle}: ${text}`, "/account/homes");
  const u = await findById(b.uid);
  const steps = BOOKING_STEPS[b.purpose];
  if (u)
    await emailMember(u, {
      subject: `Update on ${b.homeTitle}: ${text}`,
      eyebrow: "Your booking",
      heading: text,
      intro: `here is where your booking of ${b.homeTitle} stands.`,
      rows: steps.map((s, i) => [i < b.stage ? "✓ Done" : i === b.stage ? "→ Next" : "Later", s] as [string, string]),
      button: { label: "See my booking", path: "/account/homes" },
    }).catch((e) => console.error("[bookings] email failed:", e instanceof Error ? e.message : e));
}
