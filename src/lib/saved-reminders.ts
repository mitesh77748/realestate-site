import { getAgent } from "@/data/agents";
import { getArea } from "@/data/areas";
import { getProperty, properties } from "@/data/properties";
import { asProperty } from "@/lib/alerts";
import { notify } from "@/lib/events";
import { formatCompactMoney, typeLabels } from "@/lib/format";
import { allListings } from "@/lib/listings";
import { placeLine } from "@/lib/listing-types";
import { emailMember } from "@/lib/member-mail";
import { site } from "@/lib/site";
import { jsonList } from "@/lib/store";
import type { Property } from "@/lib/types";
import { allUsers, type User } from "@/lib/users";
import { heartAutomationOn } from "@/lib/wa-automations";

/*
 * Saved-home reminders: the "you left something in your basket" email for homes. A member who
 * saves a home and doesn't enquire about it hears from us at most three times, and at most one
 * email a day, however many homes they saved.
 *
 * Timing follows the shop-cart pattern (first reminder within hours, then about 1 and 3 days),
 * stretched because a home is a much bigger decision than a cart:
 *   3 hours  – "Still thinking about it?" with a site visit and the 3D tour, while it's fresh
 *   2 days   – "Homes like this get booked fast" with similar homes
 *   5 days   – a last, friendly check-in with their advisor's number
 * Separately, and at any time, they hear once if the price drops or the home is taken.
 * Emails only go out 10:00–19:30 India time (IST); anything due at night waits for the morning.
 * The job should run every hour (see /api/cron) so reminders land on time.
 * Everything stops for a home as soon as they enquire about it or remove it from Saved, and for
 * everyone who turns off emails on their account page.
 */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const STAGES = [
  { after: 3 * HOUR, kind: "nudge" },
  { after: 2 * DAY, kind: "similar" },
  { after: 5 * DAY, kind: "last" },
] as const;

/** True between 10:00 and 19:30 in India (UTC+5:30). */
export function inSendWindow(now: number) {
  const ist = new Date(now + 5.5 * HOUR);
  const m = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  return m >= 10 * 60 && m < 19 * 60 + 30;
}

type Entry = {
  /** "userId:slug" */
  key: string;
  /** When we first saw it saved. */
  first: string;
  /** How many of the three reminders went out. */
  stage: number;
  /** Price when it was saved (or at the last price-drop email). */
  price: number;
  last?: string;
};

const tracked = jsonList<Entry>("saved-reminders", 50000);

type Home = Property & { href: string; live: boolean };

function homeFor(slug: string, owners: Map<string, Home>): Home | undefined {
  const p = getProperty(slug);
  if (p) return { ...p, href: `/properties/${p.slug}`, live: true };
  return owners.get(slug);
}

/**
 * Notes newly saved homes (called when the account's Saved list changes) so the clock starts now.
 * Returns the homes that were not saved before, for the WhatsApp heart reminder.
 */
export async function noteSaved(uid: string, slugs: string[]) {
  const owners = await ownerHomes();
  const added: Home[] = [];
  await tracked.change((list) => {
    const have = new Set(list.map((e) => e.key));
    for (const s of slugs) {
      const h = homeFor(s, owners);
      if (h && !have.has(`${uid}:${s}`) && added.push(h))
        list.unshift({
          key: `${uid}:${s}`,
          first: new Date().toISOString(),
          stage: 0,
          price: h.price,
        });
    }
  });
  return added;
}

async function ownerHomes() {
  const map = new Map<string, Home>();
  for (const l of await allListings())
    map.set(`o-${l.id}`, {
      ...asProperty(l),
      href: `/owners/${l.id}`,
      live: l.status === "live",
    });
  return map;
}

const big = (url: string) =>
  url.startsWith("https://images.unsplash.com/")
    ? `${url}?auto=format&fit=crop&w=1068&q=70`
    : new URL(url, site.url).toString();

const priceText = (h: Pick<Property, "price" | "purpose">) =>
  `${formatCompactMoney(h.price)}${h.purpose === "rent" ? " /month" : ""}`;

function card(h: Home) {
  const area = getArea(h.area);
  return {
    photo: h.images[0] ? big(h.images[0]) : "",
    title: h.title,
    price: priceText(h),
    address: placeLine(h.address, area?.name),
    facts: [
      h.beds ? `${h.beds} BHK` : "",
      `${h.sqft.toLocaleString("en-IN")} sq ft`,
      typeLabels[h.type],
      h.possession ?? "",
    ]
      .filter(Boolean)
      .join(" · "),
  };
}

/** Up to three live homes like this one (same purpose and city, price within 30%), not already saved. */
function similar(h: Home, saved: Set<string>, owners: Map<string, Home>) {
  const city = getArea(h.area)?.city;
  const pool: Home[] = [
    ...properties.map((p) => ({
      ...p,
      href: `/properties/${p.slug}`,
      live: true,
    })),
    ...[...owners.values()].filter((o) => o.live),
  ];
  return pool
    .filter(
      (p) =>
        p.slug !== h.slug &&
        !saved.has(p.slug) &&
        p.purpose === h.purpose &&
        getArea(p.area)?.city === city &&
        Math.abs(p.price - h.price) <= h.price * 0.3,
    )
    .sort(
      (a, b) =>
        Number(b.area === h.area) - Number(a.area === h.area) ||
        Math.abs(a.price - h.price) - Math.abs(b.price - h.price),
    )
    .slice(0, 3);
}

type Mail = Parameters<typeof emailMember>[1];


function message(
  kind: "nudge" | "similar" | "last" | "drop" | "gone",
  u: User,
  h: Home,
  others: Home[],
  owners: Map<string, Home>,
  was?: number,
): Mail {
  const saved = new Set(u.saved);
  const alike = similar(h, saved, owners);
  const alikeRows = alike.map(
    (s, i) =>
      [`Similar ${i + 1}`, `${s.title} – ${priceText(s)}`] as [string, string],
  );
  const otherRows = others
    .slice(0, 3)
    .map(
      (o) => ["Also saved", `${o.title} – ${priceText(o)}`] as [string, string],
    );
  const agent = h.agent ? getAgent(h.agent) : undefined;
  const advisor: [string, string][] = agent
    ? [["Your advisor", `${agent.name} · ${agent.phone}`]]
    : [["Call us", site.phone]];
  const visit = { label: "Book a site visit", path: `${h.href}#enquire` };

  switch (kind) {
    case "nudge":
      return {
        subject: `Still thinking about ${h.title}?`,
        eyebrow: "Saved home",
        heading: "Still thinking about it?",
        intro: `you saved ${h.title} recently. Take the 3D tour again, or book a free site visit and see it in person. No obligation.`,
        home: card(h),
        rows: [...advisor, ...otherRows],
        button: visit,
      };
    case "similar":
      return {
        subject: `Homes like ${h.title} get booked fast`,
        eyebrow: "Saved home",
        heading: "Good homes don't wait long",
        intro: `${h.title} is still on your saved list. Homes like this in ${getArea(h.area)?.name ?? "this area"} usually get site visits within days. Book yours, or look at these similar homes.`,
        home: card(h),
        rows: [...alikeRows, ...advisor],
        button: visit,
      };
    case "last":
      return {
        subject: `Is ${h.title} still on your list?`,
        eyebrow: "Saved home",
        heading: "Shall we help you decide?",
        intro: `it's been a few days since you saved ${h.title}. If you have questions on price, loans or paperwork, your advisor can answer them in one call. This is our last reminder about this home.`,
        home: card(h),
        rows: [...advisor, ...alikeRows.slice(0, 2)],
        button: { label: "Talk to an advisor", path: `${h.href}#enquire` },
      };
    case "drop":
      return {
        subject: `Price drop: ${h.title} is now ${priceText(h)}`,
        eyebrow: "Price drop on a saved home",
        heading: "Good news: the price came down",
        intro: `a home you saved is now cheaper. It was ${formatCompactMoney(was ?? h.price)} and is now ${formatCompactMoney(h.price)}.`,
        home: card(h),
        rows: [
          ["Was", formatCompactMoney(was ?? h.price)],
          ["Now", priceText(h)],
          ...advisor,
        ],
        button: visit,
      };
    case "gone":
      return {
        subject: `${h.title} is no longer available`,
        eyebrow: "Saved home",
        heading: "This home has been taken",
        intro: `${h.title}, which you saved, is no longer available. ${alike.length ? "Here are similar homes that are." : "Your advisor can find you similar homes."}`,
        rows: [...alikeRows, ...advisor],
        button: alike[0]
          ? { label: "See similar homes", path: alike[0].href }
          : { label: "Browse homes", path: `/properties?purpose=${h.purpose}` },
      };
  }
}

/** The daily sweep. Returns how many members got a reminder. */
export async function savedReminderSweep(now = Date.now(), anyTime = false) {
  if (!anyTime && !inSendWindow(now)) return 0;
  const [users, owners] = await Promise.all([allUsers(), ownerHomes()]);
  const byUser = new Map(users.map((u) => [u.id, u]));
  let count = 0;

  // Start the clock for homes saved before this feature (or on a device that hasn't synced).
  for (const u of users) if (u.saved.length) await noteSaved(u.id, u.saved);

  const list = await tracked.read();
  const due = new Map<string, { e: Entry; h: Home; kind: string }[]>();
  const drop: string[] = [];

  for (const e of list) {
    const [uid, slug] = [
      e.key.slice(0, e.key.indexOf(":")),
      e.key.slice(e.key.indexOf(":") + 1),
    ];
    const u = byUser.get(uid);
    const h = homeFor(slug, owners);
    // Removed from Saved, account gone, or the home left the site: forget it.
    if (!u || !u.saved.includes(slug) || !h) {
      drop.push(e.key);
      continue;
    }
    // They already enquired about it: the advisor takes over from here.
    if (
      u.enquiries.some(
        (q) =>
          q.about === h.title && Date.parse(q.at) >= Date.parse(e.first) - DAY,
      )
    ) {
      drop.push(e.key);
      continue;
    }
    let kind = "";
    if (!h.live) kind = "gone";
    else if (h.price < e.price) kind = "drop";
    else if (e.stage < STAGES.length) {
      const s = STAGES[e.stage];
      if (now - Date.parse(e.first) >= s.after) kind = s.kind;
    }
    if (kind) {
      const l = due.get(uid) ?? [];
      l.push({ e, h, kind });
      due.set(uid, l);
    }
  }

  const done = new Map<string, Partial<Entry> | "drop">();
  for (const key of drop) done.set(key, "drop");

  for (const [uid, items] of due) {
    const u = byUser.get(uid)!;
    if (!u.verified) continue;
    // One email a day per person: price drops and taken homes first, then the newest save.
    const rank = { gone: 0, drop: 1, nudge: 2, similar: 3, last: 4 } as const;
    items.sort(
      (a, b) =>
        rank[a.kind as keyof typeof rank] - rank[b.kind as keyof typeof rank] ||
        Date.parse(b.e.first) - Date.parse(a.e.first),
    );
    const { e, h, kind } = items[0];
    if (e.last && now - Date.parse(e.last) < DAY) continue;
    const lastAny = list
      .filter((x) => x.key.startsWith(`${uid}:`) && x.last)
      .some((x) => now - Date.parse(x.last!) < 20 * HOUR);
    if (lastAny) continue;

    const others = u.saved
      .filter((s) => s !== h.slug)
      .map((s) => homeFor(s, owners))
      .filter((x): x is Home => Boolean(x?.live));
    const mail = message(
      kind as Parameters<typeof message>[0],
      u,
      h,
      others,
      owners,
      e.price,
    );

    await notify(uid, mail.subject, h.href);
    if (u.alerts || u.whatsapp) {
      // WhatsApp reminders come from the Auto Appy heart workflow when it is set up.
      const r = await emailMember({ ...u, email: u.alerts ? u.email : "", whatsapp: u.whatsapp && !heartAutomationOn() }, mail, "saved").catch((err) => {
        console.error(
          "[saved] email failed:",
          err instanceof Error ? err.message : err,
        );
        return "failed" as const;
      });
      if (r === "failed") continue;
    }
    count++;
    const at = new Date(now).toISOString();
    done.set(
      e.key,
      kind === "gone"
        ? "drop"
        : kind === "drop"
          ? { price: h.price, last: at }
          : { stage: e.stage + 1, last: at },
    );
  }

  if (done.size)
    await tracked.change((l) => {
      for (let i = l.length - 1; i >= 0; i--) {
        const d = done.get(l[i].key);
        if (d === "drop") l.splice(i, 1);
        else if (d) Object.assign(l[i], d);
      }
    });
  return count;
}
