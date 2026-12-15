import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { currentUser, tooMany } from "@/lib/account-server";
import { log } from "@/lib/events";
import { allUsers, findByEmail, isTeam } from "@/lib/users";
import {
  BOOKING_STEPS,
  bookings,
  crmReady,
  homeLabel,
  istIso,
  newVisit,
  pullVisits,
  pushVisit,
  saveVisit,
  tellBooking,
  tellCustomer,
  visits,
  visitTimeError,
  whenText,
  type Booking,
} from "@/lib/visits";

/* Site visits and bookings: customers see and change their own, employees manage everyone's. */

const ok = (data: object = {}) => NextResponse.json({ ok: true, ...data });
const fail = (error: string, status = 400, field?: string) =>
  NextResponse.json({ ok: false, error, field }, { status });
const text = (v: unknown, max: number) =>
  typeof v === "string"
    ? v
        .replace(/<[^>]*>/g, "")
        .trim()
        .slice(0, max)
    : "";

async function withHomes<T extends { home: string }>(list: T[]) {
  return Promise.all(
    list.map(async (x) => {
      const h = await homeLabel(x.home);
      return {
        ...x,
        href: h?.href ?? "",
        price: h?.price ?? "",
        advisor: h?.agent ? { name: h.agent.name, phone: h.agent.phone } : null,
      };
    }),
  );
}

const steps = (b: Booking) => [...BOOKING_STEPS[b.purpose]];

export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/visits/[action]">,
) {
  const { action } = await ctx.params;
  const me = await currentUser();
  if (!me) return fail("Please log in first.", 401);

  if (action === "mine") {
    // Pick up anything the team changed in the CRM since the last look.
    await pullVisits((v) => v.uid === me.id, 5, 10).catch(() => 0);
    const [v, b] = await Promise.all([visits.read(), bookings.read()]);
    return ok({
      visits: await withHomes(
        v.filter((x) => x.uid === me.id).map((x) => ({ ...x, crm: undefined })),
      ),
      bookings: await withHomes(
        b.filter((x) => x.uid === me.id).map((x) => ({ ...x, steps: steps(x) })),
      ),
    });
  }

  if (action === "team") {
    if (!isTeam(me)) return fail("Employees only.", 403);
    await pullVisits(() => true, 10, 25).catch(() => 0);
    const [v, b, users] = await Promise.all([
      visits.read(),
      bookings.read(),
      allUsers(),
    ]);
    const who = new Map(users.map((u) => [u.id, u]));
    return ok({
      crm: crmReady(),
      visits: await withHomes(v.slice(0, 400)),
      bookings: await withHomes(
        b.slice(0, 400).map((x) => ({
          ...x,
          steps: steps(x),
          customer: {
            name: who.get(x.uid)?.name ?? "Deleted account",
            email: who.get(x.uid)?.email ?? "",
            phone: who.get(x.uid)?.phone ?? "",
          },
        })),
      ),
    });
  }
  return fail("Not found", 404);
}

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/visits/[action]">,
) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host)
    return fail("Bad origin", 403);
  const { action } = await ctx.params;
  const me = await currentUser();
  if (!me) return fail("Please log in first.", 401);
  if (!me.verified) return fail("Please confirm your email first.", 403);
  const team = isTeam(me);
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const now = () => new Date().toISOString();

  if (action === "book") {
    if (tooMany(`visit:${me.id}`, 10, 60 * 60_000))
      return fail("Too many requests. Please try again later.", 429);
    const home = text(b.home, 120);
    if (!(await homeLabel(home))) return fail("We couldn't find that home.");
    const at = istIso(text(b.at, 20));
    const bad = visitTimeError(at);
    if (bad) return fail(bad, 400, "at");
    const open = (await visits.read()).some(
      (v) =>
        v.uid === me.id &&
        v.home === home &&
        (v.status === "requested" || v.status === "confirmed"),
    );
    if (open)
      return fail(
        "You already have a visit booked for this home. Change its time instead.",
      );
    const v = await newVisit({
      uid: me.id,
      name: me.name,
      email: me.email,
      phone: me.phone,
      home,
      mode: text(b.mode, 30) || "Site visit",
      at,
      note: text(b.note, 500),
      by: me.name,
    });
    return ok({ visit: v });
  }

  if (["reschedule", "cancel", "confirm", "done", "note"].includes(action)) {
    const id = text(b.id, 20);
    const v = (await visits.read()).find((x) => x.id === id);
    if (!v || (!team && v.uid !== me.id))
      return fail("We couldn't find that visit.", 404);
    if (!team && !["reschedule", "cancel"].includes(action))
      return fail("Employees only.", 403);
    if (v.status === "done" || v.status === "cancelled")
      if (action !== "note") return fail("This visit is already closed.");
    const by = team ? `${me.name} (team)` : me.name;

    if (action === "reschedule") {
      const at = istIso(text(b.at, 20));
      const bad = visitTimeError(at);
      if (bad) return fail(bad, 400, "at");
      const saved = await saveVisit(id, (x) => {
        x.at = at;
        x.status = team ? "confirmed" : "requested";
        x.history.unshift({ at: now(), by, text: `Moved to ${whenText(at)}` });
      });
      await pushVisit(saved!, "reschedule");
      if (team) await tellCustomer(saved!, "moved");
      await log(me.name, `site visit ${id} moved to ${whenText(at)}`);
      return ok({ visit: saved });
    }
    if (action === "cancel") {
      const saved = await saveVisit(id, (x) => {
        x.status = "cancelled";
        x.history.unshift({ at: now(), by, text: `Cancelled${text(b.reason, 200) ? `: ${text(b.reason, 200)}` : ""}` });
      });
      await pushVisit(saved!, "cancel");
      if (team) await tellCustomer(saved!, "cancelled");
      await log(me.name, `site visit ${id} cancelled`);
      return ok({ visit: saved });
    }
    if (action === "confirm") {
      const saved = await saveVisit(id, (x) => {
        x.status = "confirmed";
        x.history.unshift({ at: now(), by, text: `Confirmed for ${whenText(x.at)}` });
      });
      await tellCustomer(saved!, "confirmed");
      await log(me.name, `site visit ${id} confirmed`);
      return ok({ visit: saved });
    }
    if (action === "done") {
      const saved = await saveVisit(id, (x) => {
        x.status = "done";
        x.history.unshift({ at: now(), by, text: "Visit done" });
      });
      await pushVisit(saved!, "complete");
      await tellCustomer(saved!, "done");
      await log(me.name, `site visit ${id} done`);
      return ok({ visit: saved });
    }
    const note = text(b.note, 500);
    if (!note) return fail("Write a note first.");
    const saved = await saveVisit(id, (x) => {
      x.history.unshift({ at: now(), by, text: `Note: ${note}` });
    });
    return ok({ visit: saved });
  }

  /* ---------- bookings (employees only) ---------- */
  if (!team) return fail("Employees only.", 403);

  if (action === "booking-create") {
    const customer = await findByEmail(text(b.email, 200));
    if (!customer)
      return fail(
        "No account uses that email. Ask the customer to create a free account first.",
        400,
        "email",
      );
    const home = text(b.home, 120);
    const h = await homeLabel(home);
    if (!h) return fail("We couldn't find that home. Paste its link or ID.", 400, "home");
    const bk: Booking = {
      id: randomUUID().slice(0, 8).toUpperCase(),
      uid: customer.id,
      home,
      homeTitle: h.title,
      purpose: h.purpose,
      stage: Math.max(0, Math.min(Number(b.stage) || 0, BOOKING_STEPS[h.purpose].length)),
      amount: text(b.amount, 60),
      note: text(b.note, 500),
      history: [{ at: now(), by: me.name, text: "Booking started" }],
      createdAt: now(),
      updatedAt: now(),
    };
    await bookings.change((l) => void l.unshift(bk));
    await log(me.name, `booking ${bk.id} started for ${customer.name}: ${h.title}`);
    await tellBooking(bk, "Your booking has started");
    return ok({ booking: bk });
  }

  if (action === "booking-stage" || action === "booking-note") {
    const id = text(b.id, 20);
    const result = await bookings.change((l) => {
      const x = l.find((y) => y.id === id);
      if (!x) return undefined;
      if (action === "booking-stage") {
        const max = BOOKING_STEPS[x.purpose].length;
        const stage = Math.max(0, Math.min(Number(b.stage), max));
        if (Number.isNaN(stage) || stage === x.stage) return { x, said: "" };
        const said =
          stage > x.stage
            ? `${BOOKING_STEPS[x.purpose][stage - 1]} ✓`
            : `Step undone: ${BOOKING_STEPS[x.purpose][stage]}`;
        x.stage = stage;
        x.history.unshift({ at: now(), by: me.name, text: said });
        x.updatedAt = now();
        return { x: { ...x }, said };
      }
      const note = text(b.note, 500);
      x.note = note;
      x.history.unshift({ at: now(), by: me.name, text: `Note: ${note || "(cleared)"}` });
      x.updatedAt = now();
      return { x: { ...x }, said: "" };
    });
    if (!result) return fail("We couldn't find that booking.", 404);
    if (result.said) {
      await tellBooking(result.x, result.said);
      await log(me.name, `booking ${id}: ${result.said}`);
    }
    return ok({ booking: result.x });
  }

  return fail("Not found", 404);
}
