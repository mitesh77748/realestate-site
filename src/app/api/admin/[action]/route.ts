import { NextResponse } from "next/server";
import { currentUser } from "@/lib/account-server";
import {
  allListings,
  changeListings,
  cleanListing,
  listingsCsv,
  newListing,
  parseCsv,
  toCsv,
} from "@/lib/listings";
import { allUsers, isAdmin } from "@/lib/users";

/* Team dashboard: numbers, the review queue, accounts, and CSV import/export. Admins only. */

const ok = (data: object = {}) => NextResponse.json({ ok: true, ...data });
const fail = (error: string, status = 400) =>
  NextResponse.json({ ok: false, error }, { status });
const csv = (body: string, name: string) =>
  new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
    },
  });

async function admin() {
  const me = await currentUser();
  return me && isAdmin(me) ? me : undefined;
}

export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/admin/[action]">,
) {
  const { action } = await ctx.params;
  const me = await admin();
  if (!me) return fail("Team members only.", 403);
  const [users, listings] = await Promise.all([allUsers(), allListings()]);
  const day = new Date().toISOString().slice(0, 10);

  switch (action) {
    case "overview": {
      const enquiries = users.flatMap((u) =>
        u.enquiries.map((e) => ({ ...e, name: u.name, email: u.email })),
      );
      const by = (s: string) => listings.filter((l) => l.status === s).length;
      return ok({
        stats: {
          accounts: users.length,
          verified: users.filter((u) => u.verified).length,
          newToday: users.filter((u) => u.createdAt.startsWith(day)).length,
          owners: new Set(listings.map((l) => l.owner)).size,
          live: by("live"),
          pending: by("pending"),
          rejected: by("rejected"),
          enquiries: enquiries.length,
          savedHomes: users.reduce((n, u) => n + u.saved.length, 0),
          twoStep: users.filter((u) => u.twoStep).length,
        },
        queue: listings
          .filter((l) => l.status === "pending")
          .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt)),
        listings: listings
          .filter((l) => l.status !== "pending")
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
          .slice(0, 50),
        users: users
          .map((u) => ({
            name: u.name,
            email: u.email,
            phone: u.phone,
            verified: u.verified,
            role: isAdmin(u) ? "admin" : u.role,
            createdAt: u.createdAt,
            lastLogin: u.lastLogin,
            enquiries: u.enquiries.length,
          }))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, 100),
        enquiries: enquiries
          .sort((a, b) => b.at.localeCompare(a.at))
          .slice(0, 50),
      });
    }
    case "listings.csv":
      return csv(listingsCsv(listings), `aurelia-listings-${day}.csv`);
    case "accounts.csv":
      return csv(
        toCsv(
          users.map((u) => ({
            ...u,
            enquiries: u.enquiries.length,
            saved: u.saved.length,
          })),
          [
            "name",
            "email",
            "phone",
            "verified",
            "role",
            "alerts",
            "createdAt",
            "lastLogin",
            "saved",
            "enquiries",
          ],
        ),
        `aurelia-accounts-${day}.csv`,
      );
    case "enquiries.csv":
      return csv(
        toCsv(
          users.flatMap((u) =>
            u.enquiries.map((e) => ({
              ...e,
              name: u.name,
              email: u.email,
              phone: u.phone,
            })),
          ),
          ["ref", "at", "topic", "about", "name", "email", "phone"],
        ),
        `aurelia-enquiries-${day}.csv`,
      );
  }
  return fail("Not found", 404);
}

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/admin/[action]">,
) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host)
    return fail("Bad origin", 403);
  const { action } = await ctx.params;
  const me = await admin();
  if (!me) return fail("Team members only.", 403);

  if (action === "review") {
    const b = (await request.json().catch(() => ({}))) as {
      id?: string;
      decision?: string;
      note?: string;
    };
    const listing = await changeListings((all) => {
      const l = all.find((x) => x.id === b.id);
      if (!l) return undefined;
      l.status =
        b.decision === "approve"
          ? "live"
          : b.decision === "close"
            ? "closed"
            : "rejected";
      l.note =
        b.decision === "reject"
          ? String(b.note ?? "").slice(0, 300) ||
            "Please check the details and photos."
          : undefined;
      l.updatedAt = new Date().toISOString();
      return l;
    });
    return listing ? ok({ listing }) : fail("Listing not found.", 404);
  }

  if (action === "import") {
    // CSV rows become live listings under the importing team member's name. Photos are added afterwards.
    const text = await request.text();
    if (text.length > 2_000_000)
      return fail("That file is too big (2 MB at most).");
    const rows = parseCsv(text).slice(0, 500);
    if (!rows.length)
      return fail("No rows found. The first line must be the column names.");
    const errors: string[] = [];
    let added = 0;
    await changeListings((all) => {
      rows.forEach((r, i) => {
        const c = cleanListing(r);
        if (!c.ok) return void errors.push(`Row ${i + 2}: ${c.error}`);
        const l = newListing({ id: me.id, name: r.ownerName || me.name }, c);
        l.status = r.status === "draft" ? "draft" : "live";
        all.push(l);
        added++;
      });
    });
    return ok({ added, errors: errors.slice(0, 20) });
  }
  return fail("Not found", 404);
}
