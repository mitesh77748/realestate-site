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
import { allUsers, change as changeUsers, isAdmin } from "@/lib/users";
import { alertForListing, blastProject } from "@/lib/alerts";
import { log, notify, readActivity } from "@/lib/events";
import { FLAGS, getFlags, setFlag, type Flag } from "@/lib/flags";
import { dataFiles, JOBS, jobRuns, runJob, type Job } from "@/lib/jobs";
import { homeInfo, reports } from "@/lib/deals";
import { autoappyReady } from "@/lib/autoappy";
import { site } from "@/lib/site";
import type { OwnerListing } from "@/lib/listing-types";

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
    case "activity":
      return ok({ activity: (await readActivity()).slice(0, 300) });
    case "reports":
      return ok({
        reports: await Promise.all(
          (await reports.read()).slice(0, 200).map(async (r) => ({
            ...r,
            homeInfo: await homeInfo(r.home),
            by: users.find((u) => u.id === r.uid)?.name ?? "Deleted account",
          })),
        ),
      });
    case "settings": {
      const flags = await getFlags();
      const env = process.env;
      return ok({
        flags: (Object.keys(FLAGS) as Flag[]).map((k) => ({
          key: k,
          name: FLAGS[k].name,
          on: flags[k],
        })),
        jobs: (Object.keys(JOBS) as Job[]).map((k) => ({ key: k, ...JOBS[k] })),
        runs: (await jobRuns()).slice(0, 20),
        system: {
          checks: [
            [
              "Emails and codes (Autoappy)",
              autoappyReady(),
              "LEAD_WEBHOOK_URL",
            ],
            [
              "Login key kept across restarts",
              Boolean(env.SESSION_SECRET || env.OTP_SECRET),
              "SESSION_SECRET (a key is saved in .data/ until set)",
            ],
            [
              "Google sign-in",
              Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
              "GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET",
            ],
            [
              "Scheduled jobs",
              Boolean(env.CRON_SECRET),
              "CRON_SECRET, then call /api/cron daily",
            ],
            [
              "WhatsApp via Autoappy",
              env.AUTOAPPY_WHATSAPP === "on",
              "AUTOAPPY_WHATSAPP=on",
            ],
            [
              "Real website address",
              !new URL(site.url).hostname.endsWith(".example"),
              "site.url in src/lib/site.ts",
            ],
          ],
          node: process.version,
          uptimeMin: Math.round(process.uptime() / 60),
          memoryMb: Math.round(process.memoryUsage().rss / 1048576),
          mode: process.env.NODE_ENV,
          files: await dataFiles(),
        },
      });
    }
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

  if (action === "set-role") {
    const b = (await request.json().catch(() => ({}))) as {
      email?: string;
      role?: string;
    };
    const role = b.role === "staff" ? "staff" : b.role === "owner" ? "owner" : "member";
    const email = String(b.email ?? "").trim().toLowerCase();
    const done = await changeUsers((db) => {
      const u = db.users.find((x) => x.email === email);
      if (!u || u.role === "admin" || isAdmin(u)) return undefined;
      u.role = role;
      return u;
    });
    if (!done)
      return fail(
        "No account uses that email (or it is an admin). Ask them to create a free account first, then try again.",
        404,
      );
    await log(me.name, `set ${done.name} (${done.email}) as ${role === "staff" ? "employee" : role}`);
    if (role === "staff")
      await notify(done.id, "You now have an employee login. Open the team workspace to manage site visits, bookings and new projects.", "/staff");
    return ok();
  }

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
    if (!listing) return fail("Listing not found.", 404);
    const verb =
      b.decision === "approve"
        ? "approved"
        : b.decision === "close"
          ? "took down"
          : "sent back";
    await log(me.name, `${verb} “${listing.title}”`);
    if (listing.owner !== me.id)
      await notify(
        listing.owner,
        b.decision === "approve"
          ? `“${listing.title}” is live on the website.`
          : b.decision === "close"
            ? `“${listing.title}” was taken down by our team.`
            : `“${listing.title}” needs changes: ${listing.note}`,
        b.decision === "approve"
          ? `/owners/${listing.id}`
          : "/account/listings",
      );
    const alerted =
      listing.status === "live"
        ? await alertForListing(listing).catch(() => 0)
        : 0;
    return ok({ listing, alerted });
  }

  if (action === "flag") {
    const b = (await request.json().catch(() => ({}))) as {
      key?: string;
      on?: boolean;
    };
    if (!b.key || !(b.key in FLAGS)) return fail("No such switch.", 404);
    const flags = await setFlag(b.key as Flag, b.on === true);
    await log(
      me.name,
      `switched “${FLAGS[b.key as Flag].name}” ${b.on ? "on" : "off"}`,
      "warn",
    );
    return ok({ flags });
  }

  if (action === "job") {
    const b = (await request.json().catch(() => ({}))) as { job?: string };
    if (!b.job || !(b.job in JOBS)) return fail("No such job.", 404);
    return ok(await runJob(b.job as Job, me.name));
  }

  // Bulk WhatsApp about a project (listing slug or "o-<owner listing id>") through Auto Appy.
  if (action === "project-blast") {
    const b = (await request.json().catch(() => ({}))) as { ref?: string };
    if (!b.ref) return fail("Which project?", 400);
    const sent = await blastProject(b.ref);
    await log(me.name, `sent the new-project WhatsApp for ${b.ref} (${sent})`);
    return ok({ sent });
  }

  if (action === "report-act") {
    const b = (await request.json().catch(() => ({}))) as {
      id?: string;
      act?: string;
    };
    const r = await reports.change((l) => {
      const x = l.find((y) => y.id === b.id);
      if (x) x.status = b.act === "uphold" ? "upheld" : "dismissed";
      return x;
    });
    if (!r) return fail("Report not found.", 404);
    let hidden = false;
    if (b.act === "uphold" && r.home.startsWith("o:"))
      await changeListings((l) => {
        const x = l.find((y) => y.id === r.home.slice(2));
        if (x) {
          x.status = "closed";
          x.note = "Removed after a report was upheld.";
          hidden = true;
          if (x.owner !== me.id)
            void notify(
              x.owner,
              `“${x.title}” was removed after a report from a visitor (${r.reason}).`,
              "/account/listings",
            );
        }
      });
    await log(
      me.name,
      `${b.act === "uphold" ? "upheld" : "dismissed"} a report (${r.reason})`,
    );
    return ok({ hidden });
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
    const live: OwnerListing[] = [];
    await changeListings((all) => {
      rows.forEach((r, i) => {
        const c = cleanListing(r);
        if (!c.ok) return void errors.push(`Row ${i + 2}: ${c.error}`);
        const l = newListing({ id: me.id, name: r.ownerName || me.name }, c);
        l.status = r.status === "draft" ? "draft" : "live";
        l.source = "team";
        l.builder = r.builder?.slice(0, 80) || undefined;
        l.rera = r.rera?.slice(0, 40) || undefined;
        l.launch = /^(yes|true|1)$/i.test(r.launch ?? "");
        if (l.status === "live") live.push(l);
        all.push(l);
        added++;
      });
    });
    await log(
      me.name,
      `imported ${added} listing${added === 1 ? "" : "s"} from CSV`,
    );
    let alerted = 0;
    for (const l of live) alerted += await alertForListing(l).catch(() => 0);
    return ok({ added, errors: errors.slice(0, 20), alerted });
  }
  return fail("Not found", 404);
}
