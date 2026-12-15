import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getProperty } from "@/data/properties";
import { getListing } from "@/lib/listings";
import { DATA_DIR, jsonList } from "@/lib/store";
import { allUsers, isAdmin, type User } from "@/lib/users";

/*
 * Offers, rental and home-loan applications, listing reports, private documents and recent
 * searches. A "home" is either one of the site's own listings ("p:slug") or a listing posted from
 * the website ("o:id").
 */

export type Offer = {
  id: string;
  home: string;
  uid: string;
  name: string;
  amount: number;
  counter?: number;
  funding: "Home loan" | "Own funds" | "Both";
  message: string;
  status: "pending" | "countered" | "accepted" | "declined" | "withdrawn";
  at: string;
  updated: string;
};

export type Application = {
  id: string;
  kind: "rent" | "loan";
  home?: string;
  uid: string;
  name: string;
  phone: string;
  /** Rent: monthly income, move-in date, people, tenant type. Loan: amount, tenure, income, job. */
  details: Record<string, string | number | boolean>;
  docs: string[];
  /** Warnings the landlord or team should see (e.g. income below 3× rent). */
  notes: string[];
  status: "pending" | "in progress" | "approved" | "declined" | "withdrawn";
  at: string;
  updated: string;
};

export type Report = {
  id: string;
  home: string;
  uid: string;
  reason: string;
  details: string;
  status: "open" | "upheld" | "dismissed";
  at: string;
};
export type Doc = {
  id: string;
  uid: string;
  name: string;
  label: string;
  file: string;
  size: number;
  type: string;
  at: string;
};
export type SearchLog = { uid: string; query: string; at: string };

export const offers = jsonList<Offer>("offers");
export const applications = jsonList<Application>("applications");
export const reports = jsonList<Report>("reports");
export const docs = jsonList<Doc>("documents");
export const searches = jsonList<SearchLog>("search-history", 20000);

export const newId = () => randomUUID().slice(0, 10);

export type HomeInfo = {
  ref: string;
  title: string;
  price: number;
  purpose: "sale" | "rent";
  href: string;
  owner?: string;
  live: boolean;
};

/** Title, price and who answers for a home ("p:slug" or "o:id"). owner undefined = the team. */
export async function homeInfo(ref: string): Promise<HomeInfo | undefined> {
  const [kind, id] = [ref.slice(0, 2), ref.slice(2)];
  if (kind === "p:") {
    const p = getProperty(id);
    return (
      p && {
        ref,
        title: p.title,
        price: p.price,
        purpose: p.purpose,
        href: `/properties/${p.slug}`,
        live: true,
      }
    );
  }
  if (kind === "o:") {
    const l = await getListing(id);
    return (
      l && {
        ref,
        title: l.title,
        price: l.price,
        purpose: l.purpose,
        href: `/owners/${l.id}`,
        owner: l.source === "team" ? undefined : l.owner,
        live: l.status === "live",
      }
    );
  }
}

/** Accounts that answer for a home: its owner, or every team member for the site's own listings. */
export async function answerers(h: HomeInfo) {
  if (h.owner) return [h.owner];
  return (await allUsers()).filter(isAdmin).map((u) => u.id);
}

export async function canAnswer(
  h: HomeInfo,
  me: { id: string; email: string; role: string; verified: boolean },
) {
  return h.owner === me.id || isAdmin(me as Parameters<typeof isAdmin>[0]);
}

/** Recent searches by one member, newest first (for "new home matches your search" emails). */
export async function recordSearch(uid: string, query: string) {
  if (!query) return;
  await searches.change((l) => {
    const i = l.findIndex((x) => x.uid === uid && x.query === query);
    if (i >= 0) l.splice(i, 1);
    l.unshift({ uid, query, at: new Date().toISOString() });
    // Keep at most 20 per member and nothing older than 60 days.
    const cut = Date.now() - 60 * 86_400_000;
    const per = new Map<string, number>();
    for (let k = l.length - 1; k >= 0; k--)
      if (Date.parse(l[k].at) < cut) l.splice(k, 1);
    for (let k = 0; k < l.length; k++) {
      const n = (per.get(l[k].uid) ?? 0) + 1;
      per.set(l[k].uid, n);
      if (n > 20) l.splice(k--, 1);
    }
  });
}

export const DOCS_DIR = path.join(DATA_DIR, "documents");

/** Lets the document route check who may open a file. */
export async function mayOpenDoc(me: User, docId: string) {
  const d = (await docs.read()).find((x) => x.id === docId);
  if (!d) return undefined;
  if (d.uid === me.id || isAdmin(me)) return d;
  // A landlord may open documents attached to an application for their own listing.
  for (const a of await applications.read())
    if (a.docs.includes(docId) && a.home) {
      const h = await homeInfo(a.home);
      if (h?.owner === me.id) return d;
    }
}
export const readDoc = (file: string) => readFile(path.join(DOCS_DIR, file));
