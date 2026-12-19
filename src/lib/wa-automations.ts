import { getArea } from "@/data/areas";
import { formatCompactMoney } from "@/lib/format";
import { isOptedOut } from "@/lib/optout";
import { renderFor } from "@/lib/renders";
import { site } from "@/lib/site";
import { jsonList } from "@/lib/store";
import type { Property } from "@/lib/types";
import type { User } from "@/lib/users";
import { waNumber, waText } from "@/lib/whatsapp";

/*
 * Two WhatsApp automations that run in Auto Appy (each is its own workflow with a webhook). Each
 * sends through WhatsApp Cloud API (Custom API steps): the approved text template (made with Auto
 * Appy's Create message template step on the real WhatsApp account), then the picture. WhatsApp
 * only delivers the picture while the person's 24-hour window is open; the template always goes:
 *
 *   AUTOAPPY_HEART_URL        "Aurelia – Saved home (heart) reminder on WhatsApp"
 *                             The site posts once when a member hearts a home. Auto Appy waits
 *                             (HEART_REMINDER_DELAY, default "2 days"), then sends the approved
 *                             template "aurelia_saved_reminder" with the home's picture.
 *   AUTOAPPY_NEW_PROJECT_URL  "Aurelia – New project alert (bulk WhatsApp)"
 *                             When a new project goes live, the site posts once per member who is
 *                             looking to buy (for a sale project) or rent (for a rental), and Auto
 *                             Appy sends the template "aurelia_new_project" with the project's picture.
 *
 * Messages only go to members who said yes to WhatsApp, have a valid mobile number and haven't
 * replied STOP. While WA_TEST_TO is set (a test number has only one allowed recipient), every
 * message goes to that number instead, and a new-project blast sends just one test message.
 */

const testTo = () => {
  const t = (process.env.WA_TEST_TO ?? "").replace(/[^\d]/g, "");
  return t || undefined;
};

async function recipient(u: Pick<User, "phone" | "whatsapp">) {
  const test = testTo();
  if (test) return test;
  if (!u.whatsapp || !u.phone) return undefined;
  const n = waNumber(u.phone);
  if (!n || (await isOptedOut(n))) return undefined;
  return n; // digits only, e.g. 919820012345 (the form WhatsApp Cloud API wants)
}

async function post(url: string | undefined, payload: Record<string, string>) {
  if (!url) return "off" as const;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Auto Appy answered ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return "sent" as const;
}

/**
 * WhatsApp can only send a picture from a public web address. Once the site is online
 * (PUBLIC_SITE=on) that is the listing's photo-style render; until then, its first photo when that
 * is already public.
 */
export function publicImage(p: Pick<Property, "slug" | "images">) {
  const render = renderFor(p.slug);
  if (render && process.env.PUBLIC_SITE === "on") return new URL(render, site.url).toString();
  const first = p.images[0] ?? "";
  if (first.startsWith("https://images.unsplash.com/"))
    return `${first}?auto=format&fit=crop&w=1068&q=70`;
  if (first && process.env.PUBLIC_SITE === "on") return new URL(first, site.url).toString();
  return "";
}

const priceText = (p: Pick<Property, "price" | "purpose">) =>
  `${formatCompactMoney(p.price)}${p.purpose === "rent" ? " a month" : ""}`.replace("₹", "Rs ");

const placeText = (p: Pick<Property, "area">) => {
  const a = getArea(p.area);
  if (!a) return "India";
  const city = `${a.city[0].toUpperCase()}${a.city.slice(1)}`;
  return a.name.toLowerCase().includes(a.city) ? a.name : `${a.name}, ${city}`;
};

function delay() {
  const m = /^\s*(\d+)\s*(minutes?|hours?|days?)\s*$/i.exec(process.env.HEART_REMINDER_DELAY ?? "");
  if (!m) return { delayValue: "2", delayUnit: "days" };
  const unit = m[2].toLowerCase();
  return { delayValue: m[1], delayUnit: unit.endsWith("s") ? unit : `${unit}s` };
}

/** Starts the saved-home reminder for each newly hearted home. */
export async function heartReminders(
  u: Pick<User, "name" | "phone" | "whatsapp">,
  homes: (Property & { href: string })[],
) {
  const url = process.env.AUTOAPPY_HEART_URL;
  if (!url || !homes.length) return 0;
  const to = await recipient(u);
  if (!to) return 0;
  let n = 0;
  for (const h of homes.slice(0, 3)) {
    const r = await post(url, {
      kind: "heart",
      name: waText(u.name.split(" ")[0] || "there"),
      phone: to,
      homeTitle: waText(h.title),
      homePrice: priceText(h),
      homePlace: placeText(h),
      homeUrl: new URL(h.href, site.url).toString(),
      imageUrl: publicImage(h),
      ...delay(),
      savedAt: new Date().toISOString(),
    }).catch((e) => {
      console.error("[heart] Auto Appy failed:", e instanceof Error ? e.message : e);
      return "failed" as const;
    });
    if (r === "sent") n++;
  }
  return n;
}

/** True when the Auto Appy heart workflow handles WhatsApp reminders (so the site's own sweep sticks to email). */
export const heartAutomationOn = () => Boolean(process.env.AUTOAPPY_HEART_URL);

const blasted = jsonList<{ key: string; at: string }>("project-blast-sent", 50000);

/** What a member is looking for, from their saved searches, recent searches and saved homes. */
export function lookingFor(
  u: Pick<User, "searches" | "saved">,
  recent: string[],
  purposeOf: (slug: string) => Property["purpose"] | undefined,
) {
  const want = new Set<"sale" | "rent">();
  for (const q of [...u.searches.map((s) => s.query), ...recent]) {
    const p = new URLSearchParams(q).get("purpose");
    if (p === "sale" || p === "rent") want.add(p);
  }
  for (const s of u.saved) {
    const p = purposeOf(s);
    if (p) want.add(p);
  }
  return want;
}

/**
 * Bulk WhatsApp about a new project: one Auto Appy run per member looking to buy (sale) or rent
 * (rent). Each number hears about each project once. Returns how many messages were started.
 */
export async function newProjectBlast(
  p: Property & { href: string; id: string },
  members: { user: User; wants: Set<"sale" | "rent"> }[],
) {
  const url = process.env.AUTOAPPY_NEW_PROJECT_URL;
  if (!url) return 0;
  const done = new Set((await blasted.read()).map((b) => b.key));
  const test = testTo();
  const batchId = `${p.id}-${new Date().toISOString().slice(0, 10)}`;
  let n = 0;
  for (const { user, wants } of members) {
    if (!wants.has(p.purpose)) continue;
    const to = await recipient(user);
    if (!to) continue;
    const key = `${p.id}:${test ? `test:${user.id}` : to}`;
    if (done.has(key)) continue;
    const r = await post(url, {
      kind: "new_project",
      name: waText(user.name.split(" ")[0] || "there"),
      phone: to,
      purpose: p.purpose === "rent" ? "rent" : "buy",
      projectTitle: waText(p.title),
      projectPlace: placeText(p),
      projectPrice: `${p.purpose === "rent" ? "" : "from "}${priceText(p)}`,
      projectUrl: new URL(p.href, site.url).toString(),
      imageUrl: publicImage(p),
      batchId,
    }).catch((e) => {
      console.error("[project] Auto Appy failed:", e instanceof Error ? e.message : e);
      return "failed" as const;
    });
    if (r !== "sent") continue;
    n++;
    done.add(key);
    await blasted.change((l) => void l.unshift({ key, at: new Date().toISOString() }));
    if (test) break; // test number: one message is enough to see it work
  }
  return n;
}
