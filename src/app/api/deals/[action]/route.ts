import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { currentUser, tooMany } from "@/lib/account-server";
import {
  answerers,
  applications,
  canAnswer,
  docs,
  DOCS_DIR,
  homeInfo,
  newId,
  offers,
  recordSearch,
  reports,
  type Application,
  type Offer,
} from "@/lib/deals";
import { log, notify } from "@/lib/events";
import { flagOn } from "@/lib/flags";
import { formatCompactMoney } from "@/lib/format";
import { changeListings } from "@/lib/listings";
import { emailMember } from "@/lib/member-mail";
import { allUsers, findById, isAdmin } from "@/lib/users";

/* Offers, rental and home-loan applications, listing reports and private documents. */

const ok = (data: object = {}) => NextResponse.json({ ok: true, ...data });
const fail = (error: string, status = 400, field?: string) =>
  NextResponse.json({ ok: false, error, field }, { status });
const money = (v: unknown) =>
  Math.round(Number(String(v ?? "").replace(/[^\d.]/g, "")));
const text = (v: unknown, max: number) =>
  typeof v === "string"
    ? v
        .replace(/<[^>]*>/g, "")
        .trim()
        .slice(0, max)
    : "";

/** In-site notice plus email to one member. */
async function tell(
  uid: string,
  notice: string,
  href: string,
  mail?: Parameters<typeof emailMember>[1],
) {
  await notify(uid, notice, href);
  const u = await findById(uid);
  if (u && mail)
    await emailMember(u, mail).catch((e) =>
      console.error(
        "[deals] email failed:",
        e instanceof Error ? e.message : e,
      ),
    );
}

export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/deals/[action]">,
) {
  const { action } = await ctx.params;
  const me = await currentUser();
  if (!me) return fail("Please log in.", 401);
  const withHome = async <T extends { home?: string }>(list: T[]) =>
    Promise.all(
      list.map(async (x) => ({
        ...x,
        homeInfo: x.home ? await homeInfo(x.home) : undefined,
      })),
    );

  if (action === "mine") {
    const [o, a, d] = await Promise.all([
      offers.read(),
      applications.read(),
      docs.read(),
    ]);
    return ok({
      offers: await withHome(o.filter((x) => x.uid === me.id)),
      applications: await withHome(a.filter((x) => x.uid === me.id)),
      documents: d
        .filter((x) => x.uid === me.id)
        .map(({ file: _f, ...x }) => (void _f, x)),
    });
  }
  if (action === "incoming") {
    // Offers and applications this member answers for: their own listings, or everything for the team.
    const admin = isAdmin(me);
    const mine = async <T extends { home?: string }>(list: T[]) => {
      const out = [];
      for (const x of await withHome(list))
        if (admin ? true : x.homeInfo?.owner === me.id) out.push(x);
      return out;
    };
    const [o, a] = await Promise.all([offers.read(), applications.read()]);
    const users = admin ? await allUsers() : [];
    const contact = (uid: string) => {
      const u = users.find((x) => x.id === uid);
      return u ? { email: u.email, phone: u.phone } : undefined;
    };
    return ok({
      offers: (await mine(o)).map((x) => ({ ...x, contact: contact(x.uid) })),
      applications: (
        await mine(a.filter((x) => x.kind === "rent" || admin))
      ).map((x) => ({ ...x, contact: contact(x.uid) })),
    });
  }
  return fail("Not found", 404);
}

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/deals/[action]">,
) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host)
    return fail("Bad origin", 403);
  const { action } = await ctx.params;
  const me = await currentUser();
  if (!me) return fail("Please log in first.", 401);
  if (!me.verified) return fail("Please confirm your email first.", 403);

  if (action === "doc-upload") {
    if (!(await flagOn("documents")))
      return fail("Document uploads are switched off for now.", 403);
    if (tooMany(`doc:${me.id}`, 30, 60 * 60_000))
      return fail("Too many uploads. Try again later.", 429);
    const form = await request.formData().catch(() => undefined);
    const file = form?.get("file");
    if (!(file instanceof File)) return fail("Choose a file.");
    if (file.size > 8 * 1024 * 1024) return fail("Files must be under 8 MB.");
    const buf = Buffer.from(await file.arrayBuffer());
    const kind =
      buf.subarray(0, 5).toString() === "%PDF-"
        ? ["pdf", "application/pdf"]
        : buf[0] === 0xff && buf[1] === 0xd8
          ? ["jpg", "image/jpeg"]
          : buf.subarray(1, 4).toString() === "PNG"
            ? ["png", "image/png"]
            : undefined;
    if (!kind) return fail("Upload a PDF, JPG or PNG.");
    const mineCount = (await docs.read()).filter((d) => d.uid === me.id).length;
    if (mineCount >= 20)
      return fail(
        "You can keep up to 20 documents. Delete one to add another.",
      );
    const id = newId();
    await mkdir(DOCS_DIR, { recursive: true });
    await writeFile(path.join(DOCS_DIR, `${id}.${kind[0]}`), buf);
    const doc = {
      id,
      uid: me.id,
      name: text(file.name, 120) || `document.${kind[0]}`,
      label: text(form?.get("label"), 60) || "Other",
      file: `${id}.${kind[0]}`,
      size: file.size,
      type: kind[1],
      at: new Date().toISOString(),
    };
    await docs.change((l) => void l.unshift(doc));
    return ok({ document: { ...doc, file: undefined } });
  }

  const b = ((await request.json().catch(() => ({}))) ?? {}) as Record<
    string,
    unknown
  >;
  const now = new Date().toISOString();

  switch (action) {
    case "search": {
      await recordSearch(me.id, text(b.query, 400));
      return ok();
    }

    case "doc-delete": {
      const gone = await docs.change((l) => {
        const i = l.findIndex((d) => d.id === b.id && d.uid === me.id);
        return i < 0 ? undefined : l.splice(i, 1)[0];
      });
      if (!gone) return fail("Document not found.", 404);
      await unlink(path.join(DOCS_DIR, gone.file)).catch(() => undefined);
      return ok();
    }

    case "offer": {
      if (!(await flagOn("offers")))
        return fail(
          "Offers are switched off for now. Please call us instead.",
          403,
        );
      if (tooMany(`offer:${me.id}`, 10, 60 * 60_000))
        return fail("Too many offers. Try again later.", 429);
      const h = await homeInfo(text(b.home, 80));
      if (!h || !h.live) return fail("This home isn't available.", 404);
      if (h.purpose !== "sale")
        return fail("Homes for rent take applications, not offers.");
      // The team answers offers on its own listings, so it can't make them.
      if (h.owner === me.id || (!h.owner && isAdmin(me)))
        return fail("You can't make an offer on your own listing.");
      const amount = money(b.amount);
      if (!amount || amount < h.price * 0.5)
        return fail(
          `Offers must be at least half the asking price (${formatCompactMoney(Math.ceil(h.price * 0.5))}).`,
          400,
          "amount",
        );
      if (amount > h.price * 1.5)
        return fail(
          "That is more than 150% of the asking price. Please check the amount.",
          400,
          "amount",
        );
      const funding =
        (["Home loan", "Own funds", "Both"] as const).find(
          (f) => f === b.funding,
        ) ?? "Home loan";
      const all = await offers.read();
      if (all.some((o) => o.home === h.ref && o.status === "accepted"))
        return fail("This home is already under offer. Save it and we'll let you know if it comes back.");
      const exists = all.some(
        (o) =>
          o.home === h.ref &&
          o.uid === me.id &&
          ["pending", "countered"].includes(o.status),
      );
      if (exists)
        return fail(
          "You already have an open offer on this home. Withdraw it to make a new one.",
        );
      const offer: Offer = {
        id: newId(),
        home: h.ref,
        uid: me.id,
        name: me.name,
        amount,
        funding,
        message: text(b.message, 500),
        status: "pending",
        at: now,
        updated: now,
      };
      await offers.change((l) => void l.unshift(offer));
      for (const uid of await answerers(h))
        await tell(
          uid,
          `New offer of ${formatCompactMoney(amount)} on “${h.title}” from ${me.name}.`,
          h.owner ? "/account/listings" : "/admin",
          {
            subject: `New offer: ${formatCompactMoney(amount)} for ${h.title}`,
            eyebrow: "New offer",
            heading: `${formatCompactMoney(amount)} offered`,
            intro: `${me.name} made an offer on “${h.title}”.`,
            rows: [
              ["Asking price", formatCompactMoney(h.price)],
              ["Offer", formatCompactMoney(amount)],
              ["Paying with", funding],
            ],
            button: {
              label: "Answer the offer",
              path: h.owner ? "/account/listings" : "/admin",
            },
          },
        );
      await log(
        me.name,
        `offered ${formatCompactMoney(amount)} on “${h.title}”`,
      );
      return ok({ offer });
    }

    case "offer-act": {
      const act = String(b.act);
      const o = (await offers.read()).find((x) => x.id === b.id);
      if (!o) return fail("Offer not found.", 404);
      const h = await homeInfo(o.home);
      if (!h) return fail("Home not found.", 404);
      const buyer = await findById(o.uid);
      const save = (fn: (x: Offer, all: Offer[]) => void) =>
        offers.change((l) => {
          const x = l.find((y) => y.id === o.id)!;
          fn(x, l);
          x.updated = now;
          return x;
        });

      if (act === "withdraw" || act === "take") {
        if (o.uid !== me.id) return fail("Only the buyer can do this.", 403);
        if (act === "withdraw") {
          if (!["pending", "countered"].includes(o.status))
            return fail(`This offer is ${o.status}.`);
          const x = await save((x) => (x.status = "withdrawn"));
          for (const uid of await answerers(h))
            await notify(
              uid,
              `${me.name} withdrew their offer on “${h.title}”.`,
              h.owner ? "/account/listings" : "/admin",
            );
          return ok({ offer: x });
        }
        if (o.status !== "countered" || !o.counter)
          return fail("There is no counter-offer to accept.");
      } else {
        if (!(await canAnswer(h, me)))
          return fail(
            "Only the seller or our team can answer this offer.",
            403,
          );
        if (!["pending", "countered"].includes(o.status))
          return fail(`This offer is already ${o.status}.`);
      }

      if (act === "decline") {
        const x = await save((x) => (x.status = "declined"));
        if (buyer)
          await tell(
            buyer.id,
            `Your offer on “${h.title}” was declined.`,
            "/account#deals",
            {
              subject: `Your offer on ${h.title}`,
              eyebrow: "Offer update",
              heading: "Your offer was declined",
              intro: `the seller of “${h.title}” declined your offer of ${formatCompactMoney(o.amount)}. You can make a new offer at any time.`,
              button: { label: "See the home", path: h.href },
            },
          );
        await log(me.name, `declined ${o.name}'s offer on “${h.title}”`);
        return ok({ offer: x });
      }
      if (act === "counter") {
        const amount = money(b.amount);
        if (!(amount > o.amount))
          return fail(
            "A counter-offer must be higher than the buyer's offer.",
            400,
            "amount",
          );
        if (amount > h.price * 1.5)
          return fail(
            "Counter-offers can't be more than 150% of the asking price.",
            400,
            "amount",
          );
        const x = await save((x) => {
          x.status = "countered";
          x.counter = amount;
        });
        if (buyer)
          await tell(
            buyer.id,
            `The seller of “${h.title}” countered with ${formatCompactMoney(amount)}.`,
            "/account#deals",
            {
              subject: `Counter-offer on ${h.title}`,
              eyebrow: "Offer update",
              heading: `Counter-offer: ${formatCompactMoney(amount)}`,
              intro: `the seller of “${h.title}” asks for ${formatCompactMoney(amount)} instead of your ${formatCompactMoney(o.amount)}. Open your account to accept it or withdraw.`,
              button: { label: "Answer it", path: "/account#deals" },
            },
          );
        await log(
          me.name,
          `countered ${o.name}'s offer on “${h.title}” with ${formatCompactMoney(amount)}`,
        );
        return ok({ offer: x });
      }
      if (act === "accept" || act === "take") {
        let others: Offer[] = [];
        const x = await save((x, all) => {
          if (act === "take") x.amount = x.counter!;
          x.status = "accepted";
          others = all.filter(
            (y) =>
              y.home === x.home &&
              y.id !== x.id &&
              ["pending", "countered"].includes(y.status),
          );
          for (const y of others) {
            y.status = "declined";
            y.updated = now;
          }
        });
        if (act === "take")
          for (const uid of await answerers(h))
            await tell(
              uid,
              `${me.name} accepted your counter-offer of ${formatCompactMoney(x.amount)} on “${h.title}”.`,
              h.owner ? "/account/listings" : "/admin",
            );
        else if (buyer)
          await tell(
            buyer.id,
            `Your offer of ${formatCompactMoney(x.amount)} on “${h.title}” was accepted!`,
            "/account#deals",
            {
              subject: `Offer accepted: ${h.title}`,
              eyebrow: "Offer accepted",
              heading: "Good news: your offer was accepted",
              intro: `the seller accepted ${formatCompactMoney(x.amount)} for “${h.title}”. Your advisor will call you within one working day about the token amount, agreement and home-loan paperwork.`,
              button: { label: "Open my account", path: "/account#deals" },
            },
          );
        for (const y of others)
          await notify(
            y.uid,
            `Another offer was accepted on “${h.title}”, so yours was declined.`,
            "/account#deals",
          );
        await log(
          me.name,
          `${act === "take" ? "took the counter-offer" : "accepted the offer"} on “${h.title}” at ${formatCompactMoney(x.amount)}`,
        );
        return ok({ offer: x, declined: others.length });
      }
      return fail("Unknown action.");
    }

    case "apply-rent":
    case "apply-loan": {
      if (!(await flagOn("applications")))
        return fail(
          "Applications are switched off for now. Please call us instead.",
          403,
        );
      if (tooMany(`apply:${me.id}`, 10, 60 * 60_000))
        return fail("Too many applications. Try again later.", 429);
      const phone = text(b.phone, 30) || me.phone;
      if (!phone)
        return fail("Add a mobile number so we can call you.", 400, "phone");
      const docIds = Array.isArray(b.docs)
        ? (b.docs as unknown[]).filter(
            (x): x is string => typeof x === "string",
          )
        : [];
      const myDocs = (await docs.read())
        .filter((d) => d.uid === me.id)
        .map((d) => d.id);
      const attached = docIds.filter((d) => myDocs.includes(d)).slice(0, 10);
      const notes: string[] = [];
      let app: Application;
      let h: Awaited<ReturnType<typeof homeInfo>>;

      if (action === "apply-rent") {
        h = await homeInfo(text(b.home, 80));
        if (!h || !h.live) return fail("This home isn't available.", 404);
        if (h.purpose !== "rent")
          return fail("Homes for sale take offers, not rental applications.");
        if (h.owner === me.id || (!h.owner && isAdmin(me)))
          return fail("You can't apply for your own listing.");
        if (
          (await applications.read()).some(
            (a) =>
              a.home === h!.ref &&
              a.uid === me.id &&
              !["withdrawn", "declined"].includes(a.status),
          )
        )
          return fail("You already applied for this home.");
        const income = money(b.income);
        const people = Math.round(Number(b.people));
        const move = text(b.move, 10);
        if (!income)
          return fail("Enter your monthly take-home income.", 400, "income");
        if (!(people >= 1 && people <= 12))
          return fail("Number of people must be 1 to 12.", 400, "people");
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(move) ||
          Date.parse(move) < Date.now() - 86_400_000
        )
          return fail("Pick a move-in date from today onwards.", 400, "move");
        const tenant = ["Family", "Bachelor(s)", "Company lease"].includes(
          String(b.tenant),
        )
          ? String(b.tenant)
          : "Family";
        if (income < h.price * 3)
          notes.push(
            `Income ${formatCompactMoney(income)}/month is below 3× the rent (${formatCompactMoney(h.price * 3)}).`,
          );
        app = {
          id: newId(),
          kind: "rent",
          home: h.ref,
          uid: me.id,
          name: me.name,
          phone,
          details: {
            "Monthly income": income,
            "Move-in": move,
            People: people,
            Tenant: tenant,
            Pets: b.pets === true,
            Message: text(b.message, 400),
          },
          docs: attached,
          notes,
          status: "pending",
          at: now,
          updated: now,
        };
      } else {
        const amount = money(b.amount);
        const years = Math.round(Number(b.years));
        const income = money(b.income);
        if (!(amount >= 100000))
          return fail(
            "Enter the loan amount you need (at least ₹1 lakh).",
            400,
            "amount",
          );
        if (!(years >= 1 && years <= 30))
          return fail("Loan tenure must be 1 to 30 years.", 400, "years");
        if (!income)
          return fail("Enter your monthly take-home income.", 400, "income");
        const job = [
          "Salaried",
          "Self-employed",
          "Business owner",
          "NRI",
        ].includes(String(b.job))
          ? String(b.job)
          : "Salaried";
        const rate = 8.5 / 1200;
        const emi = Math.round(
          (amount * rate) / (1 - Math.pow(1 + rate, -years * 12)),
        );
        if (emi > income * 0.5)
          notes.push(
            `EMI about ${formatCompactMoney(emi)}/month at 8.5% is over half the income (${formatCompactMoney(income)}).`,
          );
        h = b.home ? await homeInfo(text(b.home, 80)) : undefined;
        app = {
          id: newId(),
          kind: "loan",
          home: h?.ref,
          uid: me.id,
          name: me.name,
          phone,
          details: {
            "Loan amount": amount,
            "Tenure (years)": years,
            "Monthly income": income,
            Employment: job,
            "EMI at 8.5%": emi,
            City: text(b.city, 40),
          },
          docs: attached,
          notes,
          status: "pending",
          at: now,
          updated: now,
        };
      }
      await applications.change((l) => void l.unshift(app));
      const what =
        app.kind === "rent"
          ? `rental application for “${h!.title}”`
          : "home-loan application";
      const to =
        app.kind === "rent" && h
          ? await answerers(h)
          : (await allUsers()).filter(isAdmin).map((u) => u.id);
      for (const uid of to)
        await notify(
          uid,
          `New ${what} from ${me.name}.`,
          app.kind === "rent" && h?.owner ? "/account/listings" : "/admin",
        );
      await tell(me.id, `We received your ${what}.`, "/account#deals", {
        subject: `We received your ${app.kind === "rent" ? "rental" : "home-loan"} application`,
        eyebrow: "Application received",
        heading: "Thank you, we have your application",
        intro:
          app.kind === "rent"
            ? `we sent your application for “${h!.title}” to the landlord. You will hear back within two working days.`
            : "our home-loan desk will compare offers from partner banks and call you within one working day.",
        button: { label: "Track it in my account", path: "/account#deals" },
      });
      await log(me.name, `sent a ${what}`);
      return ok({ application: app });
    }

    case "app-act": {
      const act = String(b.act);
      const a = (await applications.read()).find((x) => x.id === b.id);
      if (!a) return fail("Application not found.", 404);
      const h = a.home ? await homeInfo(a.home) : undefined;
      if (act === "withdraw") {
        if (a.uid !== me.id)
          return fail("Only the applicant can withdraw this.", 403);
      } else {
        const allowed =
          a.kind === "rent" && h ? await canAnswer(h, me) : isAdmin(me);
        if (!allowed)
          return fail("Only the landlord or our team can answer this.", 403);
      }
      const next = (
        {
          withdraw: "withdrawn",
          approve: "approved",
          decline: "declined",
          progress: "in progress",
        } as Record<string, Application["status"]>
      )[act];
      if (!next) return fail("Unknown action.");
      if (["approved", "declined", "withdrawn"].includes(a.status))
        return fail(`This application is already ${a.status}.`);
      const x = await applications.change((l) => {
        const y = l.find((z) => z.id === a.id)!;
        y.status = next;
        y.updated = now;
        return y;
      });
      const label =
        a.kind === "rent"
          ? `rental application for “${h?.title}”`
          : "home-loan application";
      if (act !== "withdraw")
        await tell(a.uid, `Your ${label} is now ${next}.`, "/account#deals", {
          subject: `Update on your ${a.kind === "rent" ? "rental" : "home-loan"} application`,
          eyebrow: "Application update",
          heading: `Your application is ${next}`,
          intro:
            next === "approved"
              ? `your ${label} was approved. We'll call you within one working day about the next steps.`
              : next === "declined"
                ? `your ${label} was not approved this time. Your advisor can suggest similar options.`
                : `we're working on your ${label}.`,
          button: { label: "Open my account", path: "/account#deals" },
        });
      await log(
        me.name,
        `${act === "withdraw" ? "withdrew" : `marked ${a.name}'s`} ${label} ${act === "withdraw" ? "" : next}`.trim(),
      );
      return ok({ application: x });
    }

    case "report": {
      if (!(await flagOn("reports")))
        return fail(
          "Reporting is switched off for now. Please email us instead.",
          403,
        );
      if (tooMany(`report:${me.id}`, 10, 60 * 60_000))
        return fail("Too many reports. Try again later.", 429);
      const h = await homeInfo(text(b.home, 80));
      if (!h) return fail("Home not found.", 404);
      const reason = [
        "Wrong price or details",
        "Already sold or let",
        "Photos aren't of this home",
        "Looks like a scam",
        "Other",
      ].find((r) => r === b.reason);
      if (!reason) return fail("Choose a reason.", 400, "reason");
      const details = text(b.details, 500);
      if (reason === "Other" && details.length < 5)
        return fail("Please say what is wrong.", 400, "details");
      const all = await reports.read();
      if (all.some((r) => r.home === h.ref && r.uid === me.id))
        return fail(
          "You already reported this home. Our team will look at it.",
        );
      await reports.change(
        (l) =>
          void l.unshift({
            id: newId(),
            home: h.ref,
            uid: me.id,
            reason,
            details,
            status: "open",
            at: now,
          }),
      );
      const open =
        all.filter((r) => r.home === h.ref && r.status === "open").length + 1;
      let hidden = false;
      if (open >= 3 && h.ref.startsWith("o:")) {
        // Three open reports: take an owner listing off the site until the team checks it.
        await changeListings((l) => {
          const x = l.find((y) => y.id === h.ref.slice(2));
          if (x && x.status === "live") {
            x.status = "pending";
            x.note =
              "Hidden after reports from visitors. Our team is checking it.";
            hidden = true;
          }
        });
      }
      for (const u of (await allUsers()).filter(isAdmin))
        await notify(
          u.id,
          `“${h.title}” was reported: ${reason}${hidden ? " (hidden after 3 reports)" : ""}.`,
          "/admin",
        );
      await log(me.name, `reported “${h.title}”: ${reason}`, "warn");
      return ok({ hidden });
    }
  }
  return fail("Not found", 404);
}
